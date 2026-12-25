import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Flame,
  Heart,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { useLibrary } from '@/contexts/LibraryContext';
import type { UserPlaylist } from '@/types';

interface LibraryPageProps {
  onOpenSmartCollection: (
    kind: 'favorites' | 'recent-added' | 'most-played' | 'recently-played'
  ) => void;
  onOpenPlaylist: (playlist: UserPlaylist) => void;
  onOpenArtist: (id: string) => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({
  onOpenSmartCollection,
  onOpenPlaylist,
  onOpenArtist,
}) => {
  const {
    favorites,
    recentlyAdded,
    mostPlayed,
    recentlyPlayed,
    playlists,
    follows,
    createPlaylist,
    deletePlaylist,
    reorderPlaylists,
  } = useLibrary();

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createPlaylist(name, description);
    setName('');
    setDescription('');
    setCreating(false);
  };

  const smartBoxes = [
    {
      kind: 'favorites' as const,
      title: 'Favorites',
      count: favorites.length,
      icon: Heart,
      gradient: 'from-violet-600/35 to-fuchsia-900/30',
      iconColor: 'text-violet-highlight',
    },
    {
      kind: 'recent-added' as const,
      title: 'Recently Added',
      count: recentlyAdded.length,
      icon: Sparkles,
      gradient: 'from-blue-600/35 to-indigo-900/30',
      iconColor: 'text-blue-400',
    },
    {
      kind: 'most-played' as const,
      title: 'Most Played',
      count: mostPlayed.length,
      icon: Flame,
      gradient: 'from-purple-600/35 to-violet-950/40',
      iconColor: 'text-fuchsia-300',
    },
    {
      kind: 'recently-played' as const,
      title: 'Recently Played',
      count: recentlyPlayed.length,
      icon: Clock,
      gradient: 'from-indigo-600/35 to-slate-900/50',
      iconColor: 'text-indigo-300',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-8"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Your Library</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Smart mixes, custom playlists, and followed artists.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-xs font-semibold text-white shadow-glow-sm hover:brightness-110"
        >
          <Plus size={16} />
          New Playlist
        </button>
      </div>

      {/* 4 Smart Mini Boxes */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {smartBoxes.map(({ kind, title, count, icon: Icon, gradient, iconColor }) => (
          <button
            key={kind}
            type="button"
            onClick={() => onOpenSmartCollection(kind)}
            className={`flex flex-col justify-between rounded-2xl bg-gradient-to-br ${gradient} border border-white/10 p-4 text-left transition hover:scale-[1.02] hover:border-white/25`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/30">
              <Icon size={20} className={iconColor} />
            </div>
            <div className="mt-4">
              <p className="font-display text-base font-bold text-white">{title}</p>
              <p className="text-xs text-zinc-300/80">{count} tracks</p>
            </div>
          </button>
        ))}
      </section>

      {/* Create Playlist Form */}
      {creating && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-charcoal border border-violet-brand/30 p-4 space-y-3"
        >
          <h3 className="font-display text-base font-semibold text-white">Create Playlist</h3>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name"
            className="w-full rounded-xl bg-elevated border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            className="w-full rounded-xl bg-elevated border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-xl bg-white/5 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Custom Playlists */}
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-white">Custom Playlists</h2>
        {playlists.length === 0 ? (
          <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-8 text-center">
            <p className="text-sm font-medium text-zinc-300">No playlists yet</p>
            <p className="mt-1 text-xs text-zinc-500">
              Tap &ldquo;New Playlist&rdquo; or use any track&apos;s ⋮ menu to start collecting.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {playlists.map((pl, idx) => (
              <div
                key={pl.id}
                className="flex items-center gap-3 rounded-2xl bg-charcoal border border-white/[0.06] p-2.5 transition hover:bg-elevated"
              >
                <button
                  type="button"
                  onClick={() => onOpenPlaylist(pl)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <Artwork
                    src={pl.coverUrl || pl.tracks[0]?.artworkUrl}
                    alt={pl.name}
                    className="h-12 w-12"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{pl.name}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {pl.tracks.length} tracks
                      {pl.description ? ` · ${pl.description}` : ''}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move playlist up"
                    disabled={idx === 0}
                    onClick={() => reorderPlaylists(idx, idx - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move playlist down"
                    disabled={idx === playlists.length - 1}
                    onClick={() => reorderPlaylists(idx, idx + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${pl.name}`}
                    onClick={() => deletePlaylist(pl.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Followed Artists */}
      {follows.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">Followed Artists</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {follows.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => onOpenArtist(artist.id)}
                className="flex flex-col items-center rounded-2xl bg-charcoal border border-white/[0.06] p-4 text-center transition hover:bg-elevated hover:border-violet-brand/30"
              >
                <Artwork
                  src={artist.imageUrl}
                  alt={artist.name}
                  className="h-16 w-16"
                  rounded="rounded-full"
                />
                <p className="mt-2.5 w-full truncate text-sm font-semibold text-white">
                  {artist.name}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
};
