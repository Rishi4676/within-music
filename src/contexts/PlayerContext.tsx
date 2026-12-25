import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { prefetchTrackStream } from '@/services/musicApi';
import { isNativeAndroid, playOnNative, WithinAudio } from '@/services/nativeAudio';
import { useLibrary } from './LibraryContext';
import type { RepeatMode, Track } from '@/types';

interface PlayerContextValue {
  currentTrack: Track | null;
  queue: Track[];
  currentIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  nowPlayingOpen: boolean;
  sleepMinutesLeft: number | null;
  playbackError: string | null;
  playTrack: (track: Track, contextQueue?: Track[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  playNextInQueue: (track: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIdx: number, toIdx: number) => void;
  clearQueue: () => void;
  openNowPlaying: () => void;
  closeNowPlaying: () => void;
  setSleepTimer: (minutes: number | null) => void;
  stopAll: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { recordPlay, settings } = useLibrary();

  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playRequestIdRef = useRef(0);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef(-1);
  const repeatRef = useRef<RepeatMode>('off');
  const shuffleRef = useRef(false);
  const autoplayRef = useRef(settings.autoplayQueue);
  const volumeRef = useRef(volume);
  const currentTimeRef = useRef(currentTime);
  const nextTrackRef = useRef<() => void>(() => {});
  const prevTrackRef = useRef<() => void>(() => {});
  const togglePlayPauseRef = useRef<() => void>(() => {});
  const seekToRef = useRef<(s: number) => void>(() => {});

  queueRef.current = queue;
  indexRef.current = currentIndex;
  repeatRef.current = repeat;
  shuffleRef.current = shuffle;
  autoplayRef.current = settings.autoplayQueue;
  volumeRef.current = volume;
  currentTimeRef.current = currentTime;

  const currentTrack = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  // Prefetch next 3 + prev 2 tracks for zero-latency switching
  const prefetchAround = useCallback((list: Track[], activeIdx: number) => {
    const indices = [
      activeIdx + 1,
      activeIdx + 2,
      activeIdx + 3,
      activeIdx - 1,
      activeIdx - 2,
    ].filter((i) => i >= 0 && i < list.length);

    const urls: string[] = [];
    for (const idx of indices) {
      const t = list[idx];
      if (!t?.streamUrl) continue;
      urls.push(t.streamUrl);
      if (!isNativeAndroid) prefetchTrackStream(t);
    }

    if (isNativeAndroid && urls.length > 0) {
      void WithinAudio.prefetchQueue({ urls }).catch(() => {});
    }
  }, []);

  const stopAll = useCallback(() => {
    playRequestIdRef.current += 1;
    if (isNativeAndroid) {
      void WithinAudio.stop().catch(() => {});
    } else if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setIsPlaying(false);
    setIsBuffering(false);
    setCurrentTime(0);
  }, []);

  const startTrackAt = useCallback(
    (track: Track, list: Track[], index: number) => {
      // Stale-request cancellation + instant pause for zero-latency switching
      const requestId = ++playRequestIdRef.current;
      queueRef.current = list;
      indexRef.current = index;
      setPlaybackError(null);
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(track.duration || 0);
      setQueue(list);
      setCurrentIndex(index);
      setIsPlaying(true);

      if (isNativeAndroid) {
        void WithinAudio.pause().catch(() => {});
        void playOnNative(track)
          .then(() => {
            if (playRequestIdRef.current !== requestId) return;
            recordPlay(track);
            prefetchAround(list, index);
          })
          .catch((err) => {
            if (playRequestIdRef.current !== requestId) return;
            setIsBuffering(false);
            setIsPlaying(false);
            setPlaybackError(err instanceof Error ? err.message : 'Could not stream this track.');
          });
        return;
      }

      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      audio.src = track.streamUrl;
      audio.volume = volumeRef.current;
      audio
        .play()
        .then(() => {
          if (playRequestIdRef.current !== requestId) {
            audio.pause();
            return;
          }
          setIsBuffering(false);
          setIsPlaying(true);
          recordPlay(track);
          prefetchAround(list, index);
        })
        .catch(() => {
          if (playRequestIdRef.current !== requestId) return;
          setIsBuffering(false);
          setIsPlaying(false);
          setPlaybackError('Playback blocked or stream unavailable.');
        });
    },
    [recordPlay, prefetchAround]
  );

  const playTrack = useCallback(
    (track: Track, contextQueue?: Track[]) => {
      const nextList =
        contextQueue && contextQueue.length > 0
          ? contextQueue
          : queueRef.current.some((t) => t.id === track.id)
            ? queueRef.current
            : [track, ...queueRef.current];
      const idx = nextList.findIndex((t) => t.id === track.id);
      const safeIdx = idx >= 0 ? idx : 0;
      startTrackAt(track, nextList, safeIdx);
    },
    [startTrackAt]
  );

  const nextTrack = useCallback(() => {
    const list = queueRef.current;
    if (list.length === 0) return;

    if (repeatRef.current === 'one' && indexRef.current >= 0) {
      startTrackAt(list[indexRef.current], list, indexRef.current);
      return;
    }

    let nextIdx = indexRef.current + 1;
    if (shuffleRef.current && list.length > 1) {
      let pick = indexRef.current;
      while (pick === indexRef.current) {
        pick = Math.floor(Math.random() * list.length);
      }
      nextIdx = pick;
    } else if (nextIdx >= list.length) {
      if (repeatRef.current === 'all') {
        nextIdx = 0;
      } else {
        setIsPlaying(false);
        setCurrentTime(0);
        return;
      }
    }

    startTrackAt(list[nextIdx], list, nextIdx);
  }, [startTrackAt]);

  const prevTrack = useCallback(() => {
    const list = queueRef.current;
    if (list.length === 0) return;
    if (currentTimeRef.current > 4) {
      seekToRef.current(0);
      return;
    }
    const prevIdx = indexRef.current > 0 ? indexRef.current - 1 : list.length - 1;
    startTrackAt(list[prevIdx], list, prevIdx);
  }, [startTrackAt]);

  const seekTo = useCallback((seconds: number) => {
    const clamped = Math.max(0, seconds);
    setCurrentTime(clamped);
    if (isNativeAndroid) {
      void WithinAudio.seekTo({ positionMs: Math.round(clamped * 1000) }).catch(() => {});
    } else if (audioRef.current) {
      try {
        audioRef.current.currentTime = clamped;
      } catch {
        // Ignore seek before metadata is loaded
      }
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      setIsPlaying(false);
      if (isNativeAndroid) {
        void WithinAudio.pause().catch(() => {});
      } else {
        audioRef.current?.pause();
      }
    } else {
      setIsPlaying(true);
      if (isNativeAndroid) {
        void WithinAudio.resume().catch(() => {});
      } else {
        void audioRef.current?.play().catch(() => setIsPlaying(false));
      }
    }
  }, [currentTrack, isPlaying]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.min(1, Math.max(0, vol));
    setVolumeState(clamped);
    if (isNativeAndroid) {
      void WithinAudio.setVolume({ volume: clamped }).catch(() => {});
    } else if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const playNextInQueue = useCallback((track: Track) => {
    setQueue((prev) => {
      if (prev.length === 0) return [track];
      const next = [...prev];
      const insertAt = Math.min(prev.length, Math.max(0, indexRef.current + 1));
      next.splice(insertAt, 0, track);
      return next;
    });
  }, []);

  const addToQueue = useCallback((track: Track) => {
    setQueue((prev) => [...prev, track]);
  }, []);

  const removeFromQueue = useCallback(
    (index: number) => {
      const prev = queueRef.current;
      if (index < 0 || index >= prev.length) return;
      const next = prev.filter((_, i) => i !== index);
      queueRef.current = next;
      setQueue(next);
      if (index < indexRef.current) {
        const nextIdx = Math.max(0, indexRef.current - 1);
        indexRef.current = nextIdx;
        setCurrentIndex(nextIdx);
      } else if (index === indexRef.current) {
        if (next.length === 0) {
          stopAll();
          indexRef.current = -1;
          setCurrentIndex(-1);
        } else {
          const nextIdx = Math.min(index, next.length - 1);
          startTrackAt(next[nextIdx], next, nextIdx);
        }
      }
    },
    [stopAll, startTrackAt]
  );

  const moveQueueItem = useCallback((fromIdx: number, toIdx: number) => {
    setQueue((prev) => {
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length || fromIdx === toIdx) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      queueRef.current = next;
      const activeIdx = indexRef.current;
      if (activeIdx === fromIdx) {
        indexRef.current = toIdx;
        setCurrentIndex(toIdx);
      } else if (fromIdx < activeIdx && toIdx >= activeIdx) {
        indexRef.current = activeIdx - 1;
        setCurrentIndex(activeIdx - 1);
      } else if (fromIdx > activeIdx && toIdx <= activeIdx) {
        indexRef.current = activeIdx + 1;
        setCurrentIndex(activeIdx + 1);
      }
      return next;
    });
  }, []);

  const clearQueue = useCallback(() => {
    stopAll();
    queueRef.current = [];
    indexRef.current = -1;
    setQueue([]);
    setCurrentIndex(-1);
  }, [stopAll]);

  // Keep latest callbacks in refs so audio element & native listeners never tear down on state updates
  nextTrackRef.current = nextTrack;
  prevTrackRef.current = prevTrack;
  togglePlayPauseRef.current = togglePlayPause;
  seekToRef.current = seekTo;

  // Web HTML5 Audio element + MediaSession + pagehide/beforeunload auto-stop
  useEffect(() => {
    if (isNativeAndroid) return;

    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volumeRef.current;
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime);
    const onDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (autoplayRef.current || repeatRef.current !== 'off') {
        nextTrackRef.current();
      } else {
        setIsPlaying(false);
      }
    };
    const onError = () => {
      // Ignore error fired when src is intentionally cleared on exit/stop
      if (!audio.getAttribute('src')) return;
      setIsBuffering(false);
      setIsPlaying(false);
      setPlaybackError('Stream unavailable. Try another track.');
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onDuration);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    const stopOnExit = () => {
      audio.pause();
      audio.removeAttribute('src');
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'none';
      }
    };
    window.addEventListener('pagehide', stopOnExit);
    window.addEventListener('beforeunload', stopOnExit);

    return () => {
      stopOnExit();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onDuration);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      window.removeEventListener('pagehide', stopOnExit);
      window.removeEventListener('beforeunload', stopOnExit);
    };
  }, []);

  // Web MediaSession metadata & hardware media keys
  useEffect(() => {
    if (isNativeAndroid || !('mediaSession' in navigator) || !currentTrack) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album || 'WITHIN',
      artwork: currentTrack.artworkUrl
        ? [{ src: currentTrack.artworkUrl, sizes: '512x512', type: 'image/jpeg' }]
        : [],
    });
    navigator.mediaSession.setActionHandler('play', () => togglePlayPauseRef.current());
    navigator.mediaSession.setActionHandler('pause', () => togglePlayPauseRef.current());
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrackRef.current());
    navigator.mediaSession.setActionHandler('previoustrack', () => prevTrackRef.current());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') seekToRef.current(details.seekTime);
    });
  }, [currentTrack]);

  // Native Android Media3 event listeners
  useEffect(() => {
    if (!isNativeAndroid) return;
    const handles: Array<() => void> = [];

    WithinAudio.addListener('playbackState', (ev) => {
      setIsPlaying(ev.isPlaying);
      setIsBuffering(ev.isBuffering);
      setCurrentTime(ev.positionMs / 1000);
      if (ev.durationMs > 0) setDuration(ev.durationMs / 1000);
    }).then((h) => handles.push(() => void h.remove()));

    WithinAudio.addListener('trackEnded', () => {
      if (autoplayRef.current || repeatRef.current !== 'off') nextTrackRef.current();
      else setIsPlaying(false);
    }).then((h) => handles.push(() => void h.remove()));

    WithinAudio.addListener('nextRequested', () => nextTrackRef.current()).then((h) =>
      handles.push(() => void h.remove())
    );
    WithinAudio.addListener('prevRequested', () => prevTrackRef.current()).then((h) =>
      handles.push(() => void h.remove())
    );
    WithinAudio.addListener('playbackError', (ev) => {
      setIsBuffering(false);
      setIsPlaying(false);
      setPlaybackError(ev.message || 'Playback error');
    }).then((h) => handles.push(() => void h.remove()));

    return () => {
      for (const cleanup of handles) cleanup();
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (!sleepEndAt) {
      setSleepMinutesLeft(null);
      return;
    }
    const tick = () => {
      const remainingMs = sleepEndAt - Date.now();
      if (remainingMs <= 0) {
        stopAll();
        setSleepEndAt(null);
        setSleepMinutesLeft(null);
      } else {
        setSleepMinutesLeft(Math.ceil(remainingMs / 60_000));
      }
    };
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, [sleepEndAt, stopAll]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setSleepEndAt(minutes ? Date.now() + minutes * 60_000 : null);
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        currentIndex,
        isPlaying,
        isBuffering,
        currentTime,
        duration,
        volume,
        shuffle,
        repeat,
        nowPlayingOpen,
        sleepMinutesLeft,
        playbackError,
        playTrack,
        togglePlayPause,
        nextTrack,
        prevTrack,
        seekTo,
        setVolume,
        toggleShuffle: () => setShuffle((s) => !s),
        cycleRepeat: () =>
          setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
        playNextInQueue,
        addToQueue,
        removeFromQueue,
        moveQueueItem,
        clearQueue,
        openNowPlaying: () => setNowPlayingOpen(true),
        closeNowPlaying: () => setNowPlayingOpen(false),
        setSleepTimer,
        stopAll,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
