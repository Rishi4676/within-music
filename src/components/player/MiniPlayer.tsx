import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Loader2, Pause, Play, SkipForward } from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    togglePlayPause,
    nextTrack,
    openNowPlaying,
  } = usePlayer();
  const { isLiked, toggleLike } = useLibrary();

  if (!currentTrack) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const liked = isLiked(currentTrack.id);

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="relative overflow-hidden rounded-2xl glass-strong border border-white/10 shadow-[0_-4px_30px_rgba(0,0,0,0.65)]"
    >
      {/* Top gradient progress line */}
      <div className="h-[2.5px] w-full bg-white/10">
        <div
          className="h-full bg-brand-gradient-r transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={openNowPlaying}
        onKeyDown={(e) => {
          if (e.key === 'Enter') openNowPlaying();
        }}
        className="flex items-center gap-3 px-3 py-2.5 cursor-pointer"
      >
        <Artwork
          src={currentTrack.artworkUrl}
          alt={currentTrack.title}
          className="h-11 w-11 shadow-md"
          rounded="rounded-lg"
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{currentTrack.title}</p>
          <p className="truncate text-xs text-zinc-400">{currentTrack.artist}</p>
        </div>

        <button
          type="button"
          aria-label={liked ? 'Unlike track' : 'Like track'}
          onClick={(e) => {
            e.stopPropagation();
            toggleLike(currentTrack);
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10"
        >
          <Heart
            size={18}
            className={liked ? 'fill-violet-highlight text-violet-highlight' : ''}
          />
        </button>

        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white shadow-glow-sm active:scale-95"
        >
          {isBuffering ? (
            <Loader2 size={18} className="animate-spin" />
          ) : isPlaying ? (
            <Pause size={18} className="fill-white" />
          ) : (
            <Play size={18} className="fill-white ml-0.5" />
          )}
        </button>

        <button
          type="button"
          aria-label="Next track"
          onClick={(e) => {
            e.stopPropagation();
            nextTrack();
          }}
          className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10"
        >
          <SkipForward size={18} />
        </button>
      </div>
    </motion.div>
  );
};
