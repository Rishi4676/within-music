import React from 'react';
import { MoreVertical, Play } from 'lucide-react';
import { Artwork } from './Artwork';
import { formatDuration } from '@/lib/constants';
import type { Track } from '@/types';

interface TrackRowProps {
  track: Track;
  index?: number;
  isActive?: boolean;
  isPlaying?: boolean;
  onPlay: (track: Track) => void;
  onOpenMenu: (track: Track, anchor?: HTMLElement | null) => void;
}

/**
 * Crisp mobile-first track row:
 * [cover + full-width Title + MM:SS · Artist + single ⋮ menu]
 */
export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  isActive = false,
  isPlaying = false,
  onPlay,
  onOpenMenu,
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onPlay(track)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay(track);
        }
      }}
      className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
        isActive
          ? 'bg-violet-brand/15 border border-violet-brand/30'
          : 'hover:bg-white/[0.05] active:bg-white/[0.08] border border-transparent'
      }`}
    >
      {index !== undefined && (
        <span className="hidden w-5 text-center text-xs font-medium text-zinc-500 sm:block">
          {index + 1}
        </span>
      )}

      <div className="relative shrink-0">
        <Artwork src={track.artworkUrl} alt={track.title} className="h-11 w-11" rounded="rounded-lg" />
        <div
          className={`absolute inset-0 flex items-center justify-center rounded-lg bg-black/55 transition-opacity ${
            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isActive && isPlaying ? (
            <div className="flex h-3.5 items-end gap-[2px]">
              <span className="w-[2.5px] h-full rounded-full bg-violet-highlight origin-bottom animate-eq1" />
              <span className="w-[2.5px] h-full rounded-full bg-white origin-bottom animate-eq2" />
              <span className="w-[2.5px] h-full rounded-full bg-blue-brand origin-bottom animate-eq3" />
            </div>
          ) : (
            <Play size={15} className="fill-white text-white ml-0.5" />
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-medium leading-snug ${
            isActive ? 'text-violet-highlight' : 'text-white'
          }`}
        >
          {track.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-zinc-400">
          <span className="tabular-nums">{formatDuration(track.duration)}</span>
          <span className="mx-1.5 text-zinc-600">·</span>
          <span>{track.artist}</span>
          {track.isPreview && (
            <span className="ml-1.5 rounded bg-white/10 px-1 py-[1px] text-[9px] font-semibold uppercase tracking-wider text-zinc-300">
              Preview
            </span>
          )}
        </p>
      </div>

      <button
        type="button"
        aria-label={`More actions for ${track.title}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpenMenu(track, e.currentTarget);
        }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
      >
        <MoreVertical size={18} />
      </button>
    </div>
  );
};
