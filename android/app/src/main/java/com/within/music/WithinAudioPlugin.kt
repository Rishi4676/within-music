package com.within.music

import android.content.ComponentName
import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.common.util.concurrent.ListenableFuture
import java.lang.ref.WeakReference
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

@CapacitorPlugin(name = "WithinAudio")
class WithinAudioPlugin : Plugin() {

    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var controller: MediaController? = null
    private var currentTrackId: String? = null
    private val handler = Handler(Looper.getMainLooper())
    private val prefetchPool = Executors.newFixedThreadPool(2)

    private val progressRunnable = object : Runnable {
        override fun run() {
            emitState()
            handler.postDelayed(this, 500)
        }
    }

    override fun load() {
        super.load()
        instanceRef = WeakReference(this)
        connectController()
    }

    private fun connectController() {
        val ctx = context ?: return
        val sessionToken = SessionToken(ctx, ComponentName(ctx, WithinPlaybackService::class.java))
        controllerFuture = MediaController.Builder(ctx, sessionToken).buildAsync()
        controllerFuture?.addListener({
            try {
                val ctrl = controllerFuture?.get() ?: return@addListener
                controller = ctrl
                ctrl.addListener(object : Player.Listener {
                    override fun onIsPlayingChanged(isPlaying: Boolean) {
                        emitState()
                    }

                    override fun onPlaybackStateChanged(playbackState: Int) {
                        emitState()
                        if (playbackState == Player.STATE_ENDED) {
                            notifyListeners("trackEnded", JSObject())
                        }
                    }

                    override fun onPlayerError(error: PlaybackException) {
                        val data = JSObject().put("message", error.message ?: "Stream error")
                        notifyListeners("playbackError", data)
                    }

                    override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                        if (reason == Player.MEDIA_ITEM_TRANSITION_REASON_SEEK) {
                            emitState()
                        }
                    }
                })
                handler.post(progressRunnable)
            } catch (_: Exception) {
                // Retry on next play call
            }
        }, ContextCompat.getMainExecutor(ctx))
    }

    private fun emitState() {
        val ctrl = controller ?: return
        val obj = JSObject()
            .put("isPlaying", ctrl.isPlaying)
            .put("isBuffering", ctrl.playbackState == Player.STATE_BUFFERING)
            .put("positionMs", ctrl.currentPosition.coerceAtLeast(0))
            .put("durationMs", ctrl.duration.coerceAtLeast(0))
            .put("trackId", currentTrackId)
        notifyListeners("playbackState", obj)
    }

    @PluginMethod
    fun play(call: PluginCall) {
        val url = call.getString("url") ?: run {
            call.reject("Missing stream URL")
            return
        }
        val trackId = call.getString("trackId") ?: url
        val title = call.getString("title") ?: "WITHIN"
        val artist = call.getString("artist") ?: ""
        val album = call.getString("album") ?: "WITHIN"
        val artworkUrl = call.getString("artworkUrl")

        handler.post {
            val ctrl = controller
            if (ctrl == null) {
                connectController()
                call.reject("Audio service initializing, please retry.")
                return@post
            }

            currentTrackId = trackId
            val metadataBuilder = MediaMetadata.Builder()
                .setTitle(title)
                .setArtist(artist)
                .setAlbumTitle(album)

            if (!artworkUrl.isNullOrBlank()) {
                metadataBuilder.setArtworkUri(Uri.parse(artworkUrl))
            }

            val mediaItem = MediaItem.Builder()
                .setMediaId(trackId)
                .setUri(url)
                .setMediaMetadata(metadataBuilder.build())
                .build()

            ctrl.stop()
            ctrl.setMediaItem(mediaItem)
            ctrl.prepare()
            ctrl.play()
            call.resolve()
        }
    }

    @PluginMethod
    fun pause(call: PluginCall) {
        handler.post {
            controller?.pause()
            call.resolve()
        }
    }

    @PluginMethod
    fun resume(call: PluginCall) {
        handler.post {
            controller?.play()
            call.resolve()
        }
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        handler.post {
            controller?.stop()
            controller?.clearMediaItems()
            call.resolve()
        }
    }

    @PluginMethod
    fun seekTo(call: PluginCall) {
        val positionMs = call.getLong("positionMs") ?: 0L
        handler.post {
            controller?.seekTo(positionMs.coerceAtLeast(0))
            call.resolve()
        }
    }

    @PluginMethod
    fun setVolume(call: PluginCall) {
        val volume = (call.getDouble("volume") ?: 1.0).toFloat().coerceIn(0f, 1f)
        handler.post {
            controller?.volume = volume
            call.resolve()
        }
    }

    @PluginMethod
    fun prefetchQueue(call: PluginCall) {
        val urls = call.getArray("urls")
        if (urls != null) {
            for (i in 0 until urls.length().coerceAtMost(5)) {
                val u = urls.optString(i)
                if (u.startsWith("https://")) {
                    prefetchPool.execute {
                        try {
                            val conn = URL(u).openConnection() as HttpURLConnection
                            conn.requestMethod = "HEAD"
                            conn.connectTimeout = 2500
                            conn.readTimeout = 2500
                            conn.connect()
                            conn.disconnect()
                        } catch (_: Exception) {
                            // Best-effort warm-up
                        }
                    }
                }
            }
        }
        call.resolve()
    }

    override fun handleOnDestroy() {
        handler.removeCallbacks(progressRunnable)
        handler.post {
            try {
                controller?.stop()
                controller?.clearMediaItems()
                controllerFuture?.let { MediaController.releaseFuture(it) }
                controller = null
            } catch (_: Exception) {
                // Safe teardown
            }
        }
        prefetchPool.shutdownNow()
        instanceRef = null
        super.handleOnDestroy()
    }

    companion object {
        private var instanceRef: WeakReference<WithinAudioPlugin>? = null

        fun emitTrackEnded() {
            instanceRef?.get()?.notifyListeners("trackEnded", JSObject())
        }
    }
}
