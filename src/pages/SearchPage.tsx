import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Search as SearchIcon, X } from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { TrackRow } from '@/components/common/TrackRow';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import {
  BROWSE_GENRES,
  formatCount,
  MOODS,
  TAMIL_COLLECTIONS,
  TAMIL_DIRECTORS,
} from '@/lib/constants';
import { searchMusic } from '@/services/musicApi';
import type { SearchResults, Track } from '@/types';

interface SearchPageProps {
  initialQuery?: string;
  onOpenArtist: (id: string) => void;
  onOpenAlbum: (id: string) => void;
  onOpenPlaylist: (id: string) => void;
  onOpenTrackMenu: (track: Track) => void;
}

type SearchFilter = 'all' | 'tracks' | 'artists' | 'albums' | 'playlists';

export const SearchPage: React.FC<SearchPageProps> = ({
  initialQuery = '',
  onOpenArtist,
  onOpenAlbum,
  onOpenPlaylist,
  onOpenTrackMenu,
}) => {
  const { searches, addSearchHistory, removeSearchHistory } = useLibrary();
  const { currentTrack, isPlaying, playTrack } = usePlayer();

  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setFilter('all');
    }
  }, [initialQuery]);

  // Debounced live search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setFilter('all');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      searchMusic(trimmed)
        .then((res) => {
          if (cancelled) return;
          setResults(res);
          addSearchHistory(trimmed);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 340);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, addSearchHistory]);

  const trimmed = query.trim();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Search</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Discover full-length tracks, artists, albums, and playlists.
        </p>
      </div>

      {/* Live Search Box */}
      <div className="relative">
        <SearchIcon
          size={19}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Songs, artists, albums, moods..."
          className="w-full rounded-2xl bg-charcoal border border-white/10 py-3.5 pl-11 pr-11 text-sm text-white placeholder-zinc-500 transition focus:border-violet-brand focus:shadow-glow-sm focus:outline-none"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {!trimmed ? (
        <>
          {/* Recent Searches */}
          {searches.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-zinc-400">
                <Clock size={14} />
                Recent Searches
              </h2>
              <div className="flex flex-wrap gap-2">
                {searches.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-1 rounded-full bg-charcoal border border-white/10 pl-3.5 pr-1.5 py-1.5 text-xs font-medium text-zinc-200"
                  >
                    <button
                      type="button"
                      onClick={() => setQuery(item.query)}
                      className="hover:text-violet-highlight"
                    >
                      {item.query}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${item.query}`}
                      onClick={() => removeSearchHistory(item.id)}
                      className="rounded-full p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tamil Music Spotlight */}
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-white">
              Tamil Eras &amp; Vibes
            </h2>
            <div className="flex gap-2.5 overflow-x-auto scrollbar-none pb-2">
              {TAMIL_COLLECTIONS.filter((c) => !c.query.startsWith('__')).map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setQuery(col.query)}
                  className={`flex h-20 w-36 shrink-0 flex-col justify-end rounded-2xl bg-gradient-to-br ${col.gradient} border border-white/10 p-3 text-left transition hover:scale-[1.03] hover:border-white/25`}
                >
                  <span className="font-display text-sm font-bold text-white leading-tight">
                    {col.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Tamil Music Directors & Singers */}
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-white">
              Music Directors &amp; Artists
            </h2>
            <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2">
              {TAMIL_DIRECTORS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setQuery(d.query)}
                  className={`shrink-0 rounded-full bg-gradient-to-r ${d.gradient} border border-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:border-white/30`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </section>

          {/* Mood Cards */}
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-white">Browse by Mood</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuery(m.query)}
                  className={`flex h-24 flex-col justify-end rounded-2xl bg-gradient-to-br ${m.gradient} border border-white/10 p-4 text-left transition hover:scale-[1.02] hover:border-white/25`}
                >
                  <p className="font-display text-base font-bold text-white">{m.label}</p>
                  <p className="text-[11px] text-zinc-300/85 truncate">{m.subtitle}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Genre Cards */}
          <section>
            <h2 className="mb-3 font-display text-lg font-semibold text-white">Browse Genres</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {BROWSE_GENRES.map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => setQuery(g.query)}
                  className={`flex h-24 items-end rounded-2xl bg-gradient-to-br ${g.gradient} border border-white/10 p-4 text-left transition hover:scale-[1.02] hover:border-white/25`}
                >
                  <span className="font-display text-lg font-bold text-white">{g.label}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      ) : loading ? (
        <div className="flex min-h-[38vh] items-center justify-center">
          <BrandLoader label={`Searching "${trimmed}"...`} />
        </div>
      ) : results ? (
        <>
          {/* Filter Pills */}
          <div className="flex gap-2 overflow-x-auto scrollbar-none">
            {(
              [
                ['all', 'All'],
                ['tracks', `Songs (${results.tracks.length})`],
                ['artists', `Artists (${results.artists.length})`],
                ['albums', `Albums (${results.albums.length})`],
                ['playlists', `Playlists (${results.playlists.length})`],
              ] as Array<[SearchFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === id
                    ? 'bg-brand-gradient text-white shadow-glow-sm'
                    : 'bg-charcoal border border-white/10 text-zinc-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(filter === 'all' || filter === 'tracks') && results.tracks.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Songs</h2>
              <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2">
                {results.tracks
                  .slice(0, filter === 'all' ? 8 : 30)
                  .map((track) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      isActive={currentTrack?.id === track.id}
                      isPlaying={isPlaying}
                      onPlay={(tr) => playTrack(tr, results.tracks)}
                      onOpenMenu={onOpenTrackMenu}
                    />
                  ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'artists') && results.artists.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Artists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {results.artists.slice(0, filter === 'all' ? 5 : 15).map((artist) => (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() => onOpenArtist(artist.id)}
                    className="flex flex-col items-center rounded-2xl bg-charcoal border border-white/[0.06] p-4 text-center transition hover:bg-elevated hover:border-violet-brand/30"
                  >
                    <Artwork
                      src={artist.imageUrl}
                      alt={artist.name}
                      className="h-20 w-20"
                      rounded="rounded-full"
                    />
                    <p className="mt-3 w-full truncate text-sm font-semibold text-white">
                      {artist.name}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {artist.followers ? `${formatCount(artist.followers)} followers` : 'Artist'}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'albums') && results.albums.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Albums</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {results.albums.slice(0, filter === 'all' ? 4 : 16).map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onOpenAlbum(album.id)}
                    className="rounded-2xl bg-charcoal border border-white/[0.06] p-3 text-left transition hover:bg-elevated hover:border-violet-brand/30"
                  >
                    <Artwork
                      src={album.artworkUrl}
                      alt={album.title}
                      className="aspect-square w-full"
                      rounded="rounded-xl"
                    />
                    <p className="mt-2.5 truncate text-sm font-semibold text-white">{album.title}</p>
                    <p className="truncate text-xs text-zinc-400">{album.artist}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'playlists') && results.playlists.length > 0 && (
            <section>
              <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Playlists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {results.playlists.slice(0, filter === 'all' ? 4 : 16).map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => onOpenPlaylist(pl.id)}
                    className="rounded-2xl bg-charcoal border border-white/[0.06] p-3 text-left transition hover:bg-elevated hover:border-violet-brand/30"
                  >
                    <Artwork
                      src={pl.artworkUrl}
                      alt={pl.title}
                      className="aspect-square w-full"
                      rounded="rounded-xl"
                    />
                    <p className="mt-2.5 truncate text-sm font-semibold text-white">{pl.title}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {pl.creator} · {pl.trackCount} tracks
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.tracks.length === 0 &&
            results.artists.length === 0 &&
            results.albums.length === 0 &&
            results.playlists.length === 0 && (
              <div className="rounded-3xl bg-charcoal border border-white/[0.06] p-10 text-center">
                <p className="font-display text-lg font-semibold text-white">No matches found</p>
                <p className="mt-1 text-sm text-zinc-400">
                  Try another artist name, song title, or mood keyword.
                </p>
              </div>
            )}
        </>
      ) : null}
    </motion.div>
  );
};
