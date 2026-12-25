package com.within.music

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * Native in-app APK updater plugin using FileProvider + REQUEST_INSTALL_PACKAGES.
 * Streams progress updates back to the full-screen UpdateScreen UI.
 */
@CapacitorPlugin(name = "WithinUpdater")
class WithinUpdaterPlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    @PluginMethod
    fun getAppVersion(call: PluginCall) {
        val ctx = context ?: return call.reject("Context unavailable")
        val info = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        val versionCode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.longVersionCode.toInt()
        } else {
            @Suppress("DEPRECATION")
            info.versionCode
        }
        val ret = JSObject()
            .put("versionName", info.versionName ?: "1.0.0")
            .put("versionCode", versionCode)
        call.resolve(ret)
    }

    @PluginMethod
    fun downloadAndInstall(call: PluginCall) {
        val urlString = call.getString("url") ?: return call.reject("Missing APK URL")
        val fileName = call.getString("fileName") ?: "within-latest.apk"
        val ctx = context ?: return call.reject("Context unavailable")

        // Prompt user for "Install unknown apps" permission if not yet granted
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !ctx.packageManager.canRequestPackageInstalls()
        ) {
            val intent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${ctx.packageName}")
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            ctx.startActivity(intent)
            call.reject("Please enable Install Unknown Apps for WITHIN and tap Update again.")
            return
        }

        scope.launch {
            try {
                val updatesDir = File(ctx.cacheDir, "updates").apply { mkdirs() }
                val apkFile = File(updatesDir, fileName)
                if (apkFile.exists()) apkFile.delete()

                val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15_000
                    readTimeout = 30_000
                    instanceFollowRedirects = true
                    connect()
                }

                if (conn.responseCode !in 200..299) {
                    call.reject("Download failed with HTTP ${conn.responseCode}")
                    return@launch
                }

                val totalBytes = conn.contentLengthLong
                var downloadedBytes = 0L
                var lastProgress = -1

                conn.inputStream.use { input ->
                    FileOutputStream(apkFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var read: Int
                        while (input.read(buffer).also { read = it } != -1) {
                            output.write(buffer, 0, read)
                            downloadedBytes += read
                            val progress = if (totalBytes > 0) {
                                ((downloadedBytes * 100) / totalBytes).toInt()
                            } else {
                                0
                            }
                            if (progress != lastProgress) {
                                lastProgress = progress
                                val ev = JSObject()
                                    .put("progress", progress)
                                    .put("downloadedBytes", downloadedBytes)
                                    .put("totalBytes", totalBytes)
                                notifyListeners("downloadProgress", ev)
                            }
                        }
                        output.flush()
                    }
                }
                conn.disconnect()

                val apkUri = FileProvider.getUriForFile(
                    ctx,
                    "${ctx.packageName}.fileprovider",
                    apkFile
                )

                val installIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(apkUri, "application/vnd.android.package-archive")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                ctx.startActivity(installIntent)
                call.resolve()
            } catch (e: Exception) {
                call.reject(e.message ?: "Failed to download APK update")
            }
        }
    }

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }
}
