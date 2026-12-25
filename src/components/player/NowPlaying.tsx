import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { formatDuration } from '@/lib/constants';
import { fetchLyrics } from '@/services/musicApi';
import type { LyricsResult } from '@/types';

type DrawerMode = 'none' | 'queue' | 'lyrics';

interface SyncedLine {
  time: number;
  text: string;
}

function parseLrc(lrc?: string): SyncedLine[] {
  if (!lrc) return [];
  const lines: SyncedLine[] = [];
  const regex = /^\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]\s*(.*)$/;
  for (const raw of lrc.split('\n')) {
    const match = raw.match(regex);
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const ms = match[3] ? Number(match[3].padEnd(3, '0')) : 0;
    const text = match[4].trim();
    if (text) lines.push({ time: min * 60 + sec + ms / 1000, text });
  }
  return lines;
}

export const NowPlaying: React.FC = () => {
  const {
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
    closeNowPlaying,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekTo,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    playTrack,
    removeFromQueue,
    setSleepTimer,
  } = usePlayer();
  const { isLiked, toggleLike } = useLibrary();

  const [drawer, setDrawer] = useState<DrawerMode>('none');
  const [lyrics, setLyrics] = useState<LyricsResult | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);

  useEffect(() => {
    if (!nowPlayingOpen || !currentTrack || drawer !== 'lyrics') return;
    let active = true;
    setLyrics(null);
    setLyricsLoading(true);
    fetchLyrics(currentTrack.artist, currentTrack.title)
      .then((res) => active && setLyrics(res))
      .finally(() => active && setLyricsLoading(false));
    return () => {
      active = false;
    };
  }, [nowPlayingOpen, currentTrack, drawer]);

  const syncedLines = useMemo(() => parseLrc(lyrics?.syncedLyrics), [lyrics?.syncedLyrics]);
  const activeLyricIdx = useMemo(() => {
    if (syncedLines.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < syncedLines.length; i++) {
      if (currentTime >= syncedLines[i].time) idx = i;
      else break;
    }
    return idx;
  }, [syncedLines, currentTime]);

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <AnimatePresence>
      {nowPlayingOpen && currentTrack && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          className="fixed inset-0 z-[60] flex flex-col bg-void overflow-hidden safe-area-top safe-area-bottom"
        >
          {/* Ambient glow backdrop from current track artwork */}
          {currentTrack.artworkUrl && (
            <img
              src={currentTrack.artworkUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl saturate-150"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-void/60 via-obsidian/80 to-void" />

          {/* Header */}
          <div className="relative z-10 flex items-center justify-between px-4 py-3 sm:px-8">
            <button
              type="button"
              onClick={closeNowPlaying}
              aria-label="Collapse player"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            >
              <ChevronDown size={22} />
            </button>
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-violet-highlight">
                Now Playing
              </p>
              <p className="max-w-[200px] truncate text-xs text-zinc-400">
                {currentTrack.album || currentTrack.provider.toUpperCase()}
              </p>
            </div>
            <button
              type="button"
              aria-label="Sleep timer"
              onClick={() => setSleepTimer(sleepMinutesLeft ? null : 30)}
              className={`flex h-10 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
                sleepMinutesLeft
                  ? 'bg-violet-brand/25 text-violet-highlight border border-violet-brand/40'
                  : 'bg-white/10 text-zinc-300 hover:bg-white/15'
              }`}
            >
              <Moon size={15} />
              {sleepMinutesLeft ? `${sleepMinutesLeft}m` : ''}
            </button>
          </div>

          {/* Center stage */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pb-4">
            {drawer === 'none' ? (
              <div className="flex w-full max-w-md flex-col items-center">
                <motion.div
                  key={currentTrack.id}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: isPlaying ? 1 : 0.95, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="relative mb-6 w-full max-w-[300px] sm:max-w-[340px] aspect-square"
                >
                  <div className="absolute -inset-3 rounded-[2rem] bg-brand-gradient opacity-20 blur-2xl" />
                  <Artwork
                    src={currentTrack.artworkUrl}
                    alt={currentTrack.title}
                    className="relative h-full w-full shadow-2xl border border-white/10"
                    rounded="rounded-3xl"
                    fallbackIconSize={52}
                  />
                </motion.div>

                <div className="flex w-full items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-2xl font-bold text-white">
                      {currentTrack.title}
                    </h2>
                    <p className="mt-0.5 truncate text-sm text-zinc-400">{currentTrack.artist}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle favorite"
                    onClick={() => toggleLike(currentTrack)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/5 hover:bg-white/10"
                  >
                    <Heart
                      size={22}
                      className={
                        isLiked(currentTrack.id)
                          ? 'fill-violet-highlight text-violet-highlight'
                          : 'text-zinc-300'
                      }
                    />
                  </button>
                </div>

                {playbackError && (
                  <p className="mt-2 w-full rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 text-center text-xs text-rose-300">
                    {playbackError}
                  </p>
                )}
              </div>
            ) : drawer === 'queue' ? (
              <div className="flex h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl glass p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-white">
                    Up Next ({queue.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="text-xs font-medium text-violet-highlight"
                  >
                    Artwork
                  </button>
                </div>
                <div className="flex-1 space-y-1 overflow-y-auto pr-1">
                  {queue.map((t, idx) => (
                    <div
                      key={`${t.id}-${idx}`}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${
                        idx === currentIndex
                          ? 'bg-violet-brand/20 border border-violet-brand/35'
                          : 'hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(t, queue)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <Artwork src={t.artworkUrl} alt={t.title} className="h-10 w-10" rounded="rounded-lg" />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-medium ${
                              idx === currentIndex ? 'text-violet-highlight' : 'text-white'
                            }`}
                          >
                            {t.title}
                          </p>
                          <p className="truncate text-xs text-zinc-400">
                            {formatDuration(t.duration)} · {t.artist}
                          </p>
                        </div>
                      </button>
                      {idx !== currentIndex && (
                        <button
                          type="button"
                          aria-label="Remove from queue"
                          onClick={() => removeFromQueue(idx)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-rose-400"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full max-w-lg flex-col overflow-hidden rounded-3xl glass p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-white">Lyrics</h3>
                  <button
                    type="button"
                    onClick={() => setDrawer('none')}
                    className="text-xs font-medium text-violet-highlight"
                  >
                    Artwork
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto pr-2">
                  {lyricsLoading ? (
                    <div className="flex h-full items-center justify-center">
                      <BrandLoader label="Fetching lyrics..." />
                    </div>
                  ) : syncedLines.length > 0 ? (
                    <div className="space-y-3 py-4">
                      {syncedLines.map((line, i) => (
                        <button
                          key={`${line.time}-${i}`}
                          type="button"
                          onClick={() => seekTo(line.time)}
                          className={`block w-full text-left text-lg font-semibold transition-all ${
                            i === activeLyricIdx
                              ? 'text-white scale-[1.01] drop-shadow-[0_0_12px_rgba(139,92,246,0.5)]'
                              : 'text-zinc-500 hover:text-zinc-300'
                          }`}
                        >
                          {line.text}
                        </button>
                      ))}
                    </div>
                  ) : lyrics?.plainLyrics ? (
                    <p className="whitespace-pre-line text-sm leading-7 text-zinc-200">
                      {lyrics.plainLyrics}
                    </p>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-center text-zinc-400">
                      <Mic2 size={32} className="mb-3 text-zinc-600" />
                      <p className="text-sm font-medium">No lyrics found for this track.</p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Instrumental or independent release.
                      </p>
                    </div>
                  )}
                </div>
                {lyrics?.source && (
                  <p className="mt-2 text-right text-[10px] text-zinc-500">
                    Lyrics via {lyrics.source}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="relative z-10 mx-auto w-full max-w-md space-y-4 px-6 pb-6">
            {/* Seek bar */}
            <div>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(currentTime, duration || 1)}
                onChange={(e) => seekTo(Number(e.target.value))}
                className="within-slider w-full"
                style={{
                  background: `linear-gradient(90deg, #8B5CF6 ${progress}%, #3B82F6 ${progress}%, rgba(255,255,255,0.16) ${progress}%)`,
                  borderRadius: '9999px',
                  height: '4px',
                }}
              />
              <div className="mt-1.5 flex justify-between text-[11px] font-medium text-zinc-400 tabular-nums">
                <span>{formatDuration(currentTime)}</span>
                <span>{formatDuration(duration)}</span>
              </div>
            </div>

            {/* Transport */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Toggle shuffle"
                onClick={toggleShuffle}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                  shuffle ? 'text-violet-highlight bg-violet-brand/15' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shuffle size={20} />
              </button>

              <button
                type="button"
                aria-label="Previous track"
                onClick={prevTrack}
                className="flex h-12 w-12 items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-95"
              >
                <SkipBack size={26} className="fill-white" />
              </button>

              <button
                type="button"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                onClick={togglePlayPause}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow transition hover:brightness-110 active:scale-95"
              >
                {isBuffering ? (
                  <Loader2 size={28} className="animate-spin" />
                ) : isPlaying ? (
                  <Pause size={28} className="fill-white" />
                ) : (
                  <Play size={28} className="fill-white ml-1" />
                )}
              </button>

              <button
                type="button"
                aria-label="Next track"
                onClick={nextTrack}
                className="flex h-12 w-12 items-center justify-center rounded-full text-white hover:bg-white/10 active:scale-95"
              >
                <SkipForward size={26} className="fill-white" />
              </button>

              <button
                type="button"
                aria-label="Cycle repeat mode"
                onClick={cycleRepeat}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition ${
                  repeat !== 'off'
                    ? 'text-violet-highlight bg-violet-brand/15'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {repeat === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
              </button>
            </div>

            {/* Volume + Drawer toggles */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="hidden sm:flex items-center gap-2 flex-1 max-w-[160px]">
                <button
                  type="button"
                  aria-label="Mute"
                  onClick={() => setVolume(volume > 0 ? 0 : 0.85)}
                  className="text-zinc-400 hover:text-white"
                >
                  {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="within-slider w-full"
                  style={{
                    background: `linear-gradient(90deg, #A78BFA ${volume * 100}%, rgba(255,255,255,0.16) ${volume * 100}%)`,
                    borderRadius: '9999px',
                    height: '4px',
                  }}
                />
              </div>

              <div className="flex w-full sm:w-auto items-center justify-around sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDrawer((d) => (d === 'lyrics' ? 'none' : 'lyrics'))}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                    drawer === 'lyrics'
                      ? 'bg-violet-brand/25 text-violet-highlight border border-violet-brand/40'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <Mic2 size={15} />
                  Lyrics
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer((d) => (d === 'queue' ? 'none' : 'queue'))}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                    drawer === 'queue'
                      ? 'bg-violet-brand/25 text-violet-highlight border border-violet-brand/40'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  <ListMusic size={15} />
                  Up Next
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
