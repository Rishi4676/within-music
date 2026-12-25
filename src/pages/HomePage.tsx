import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Disc3, Play, RefreshCw, Sparkles } from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { TrackRow } from '@/components/common/TrackRow';
import { useAuth } from '@/contexts/AuthContext';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import {
  getGreeting,
  MOODS,
  TAMIL_COLLECTIONS,
  TAMIL_DIRECTORS,
  type TamilDirectoryGroup,
} from '@/lib/constants';
import { fetchTamilLiveChart, fetchTamilSongs } from '@/services/musicApi';
import type { HomeFeed, MoodId, OnlinePlaylist, Track } from '@/types';

interface HomePageProps {
  feed: HomeFeed | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenPlaylist: (playlist: OnlinePlaylist) => void;
  onOpenTrackMenu: (track: Track) => void;
  onBrowseMood: (mood: MoodId) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  feed,
  loading,
  error,
  onRetry,
  onOpenPlaylist,
  onOpenTrackMenu,
  onBrowseMood,
}) => {
  const { user } = useAuth();
  const { recentlyPlayed } = useLibrary();
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const [activeMood, setActiveMood] = useState<MoodId>('chill');
  const [activeTamilId, setActiveTamilId] = useState('charts');
  const [tamilHeading, setTamilHeading] = useState('Live Top Charts');
  const [tamilTracks, setTamilTracks] = useState<Track[]>([]);
  const [tamilLoading, setTamilLoading] = useState(false);
  const [tamilExpanded, setTamilExpanded] = useState(false);
  const [directorGroup, setDirectorGroup] = useState<TamilDirectoryGroup>('all');
  const [activeDirectorId, setActiveDirectorId] = useState<string | null>(null);
  const [directorTracks, setDirectorTracks] = useState<Track[]>([]);
  const [directorLoading, setDirectorLoading] = useState(false);

  const displayedTamil =
    activeTamilId === 'charts'
      ? (feed?.tamilTrending ?? feed?.tamil ?? [])
      : activeTamilId === 'all'
        ? (feed?.tamil ?? [])
        : activeTamilId === 'old-gold'
          ? (feed?.tamilOldGold ?? [])
          : tamilTracks;

  const filteredDirectors =
    directorGroup === 'all'
      ? TAMIL_DIRECTORS
      : TAMIL_DIRECTORS.filter((d) => d.era === directorGroup);

  const activeDirector = TAMIL_DIRECTORS.find((d) => d.id === activeDirectorId) ?? null;
  const oldGoldPreview = feed?.tamilOldGold ?? [];

  const handleSelectTamil = (id: string, label: string, query: string) => {
    setActiveTamilId(id);
    setTamilHeading(label);
    setTamilExpanded(false);
    if (id === 'charts' || id === 'all' || id === 'old-gold') return;
    setTamilLoading(true);
    fetchTamilSongs(query)
      .then((list) => setTamilTracks(list))
      .finally(() => setTamilLoading(false));
  };

  const handleRefreshCharts = () => {
    setTamilLoading(true);
    void fetchTamilLiveChart(true).finally(() => {
      setTamilLoading(false);
      onRetry();
    });
  };

  const handleSelectDirector = (id: string, query: string) => {
    setActiveDirectorId(id);
    setDirectorLoading(true);
    fetchTamilSongs(query)
      .then((list) => setDirectorTracks(list))
      .finally(() => setDirectorLoading(false));
  };

  const updatedLabel = feed?.updatedAt
    ? new Date(feed.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <BrandLoader size="lg" label="Tuning your feed..." />
      </div>
    );
  }

  if (error && !feed) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 text-center">
        <p className="font-display text-xl font-semibold text-white">Unable to load music feed</p>
        <p className="max-w-sm text-sm text-zinc-400">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-glow-sm"
        >
          <RefreshCw size={15} />
          Try Again
        </button>
      </div>
    );
  }

  const moodTracks = feed?.moods[activeMood] ?? [];
  const quickPicks = feed?.quickPicks ?? [];
  const trending = feed?.trending ?? [];
  const newReleases = feed?.newReleases ?? [];
  const playlists = feed?.featuredPlaylists ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Hero Greeting */}
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-highlight">
            Every sound. Right within reach.
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            {getGreeting(user && !user.isGuest ? user.displayName : null)}
          </h1>
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMood(m.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
                activeMood === m.id
                  ? 'bg-brand-gradient border-transparent text-white shadow-glow-sm'
                  : 'bg-charcoal border-white/10 text-zinc-300 hover:border-violet-brand/40'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* Quick Picks grid */}
      {quickPicks.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">Quick Picks</h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {quickPicks.slice(0, 8).map((track) => {
              const active = currentTrack?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(track, quickPicks)}
                  className={`group flex items-center gap-3 overflow-hidden rounded-2xl border p-2 text-left transition ${
                    active
                      ? 'bg-violet-brand/15 border-violet-brand/40'
                      : 'bg-charcoal border-white/[0.06] hover:bg-elevated hover:border-white/15'
                  }`}
                >
                  <Artwork
                    src={track.artworkUrl}
                    alt={track.title}
                    className="h-12 w-12"
                    rounded="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold ${
                        active ? 'text-violet-highlight' : 'text-white'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-zinc-400">{track.artist}</p>
                  </div>
                  <span className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white opacity-0 transition group-hover:opacity-100">
                    <Play size={14} className="fill-white ml-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Tamil Live Charts & Era Spotlight */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-white">Tamil Hits</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Charts{updatedLabel ? ` · ${updatedLabel}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRefreshCharts}
              className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <RefreshCw size={12} className={tamilLoading ? 'animate-spin' : ''} />
              Refresh
            </button>
            {displayedTamil.length > 10 && (
              <button
                type="button"
                onClick={() => setTamilExpanded((v) => !v)}
                className="text-xs font-semibold text-violet-highlight hover:underline"
              >
                {tamilExpanded ? 'Show less' : `View all (${displayedTamil.length})`}
              </button>
            )}
          </div>
        </div>

        <div className="mb-3 flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {TAMIL_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => handleSelectTamil(col.id, col.label, col.query)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition border ${
                activeTamilId === col.id
                  ? 'bg-brand-gradient border-transparent text-white shadow-glow-sm'
                  : 'bg-charcoal border-white/10 text-zinc-300 hover:border-violet-brand/40'
              }`}
            >
              {col.label}
            </button>
          ))}
        </div>

        {tamilLoading ? (
          <div className="flex h-36 items-center justify-center rounded-2xl bg-obsidian border border-white/[0.06]">
            <BrandLoader size="sm" label={`Loading ${tamilHeading}...`} />
          </div>
        ) : displayedTamil.length > 0 ? (
          <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2 space-y-0.5">
            {(tamilExpanded ? displayedTamil : displayedTamil.slice(0, 10)).map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                onPlay={(tr) => playTrack(tr, displayedTamil)}
                onOpenMenu={onOpenTrackMenu}
              />
            ))}
          </div>
        ) : null}
      </section>

      {/* Old Gold Tamil Classics */}
      {oldGoldPreview.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <Disc3 size={18} className="text-amber-300" />
              Old Gold Tamil Classics
            </h2>
            <span className="text-xs text-zinc-400">Ilaiyaraaja · MSV · SPB · 90s</span>
          </div>
          <div className="flex gap-3.5 overflow-x-auto scrollbar-none pb-2">
            {oldGoldPreview.slice(0, 12).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, oldGoldPreview)}
                className="group w-36 shrink-0 text-left"
              >
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.06]">
                  <Artwork
                    src={track.artworkUrl}
                    alt={track.title}
                    className="aspect-square w-36"
                    rounded="rounded-2xl"
                  />
                  <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-white opacity-0 shadow-glow-sm transition group-hover:opacity-100">
                    <Play size={15} className="fill-white ml-0.5" />
                  </span>
                </div>
                <p className="mt-2 truncate text-sm font-medium text-white">{track.title}</p>
                <p className="truncate text-xs text-zinc-400">{track.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Every Tamil Music Director & Singer */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">
            Tamil Music Directors &amp; Artists
          </h2>
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
            {(
              [
                ['all', 'All'],
                ['modern', 'Modern'],
                ['2000s', '2000s'],
                ['old-gold', 'Old Gold'],
                ['singers', 'Singers'],
              ] as Array<[TamilDirectoryGroup, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDirectorGroup(id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition border ${
                  directorGroup === id
                    ? 'bg-violet-brand/25 border-violet-brand/50 text-white'
                    : 'bg-charcoal border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredDirectors.map((dir) => {
            const selected = activeDirectorId === dir.id;
            return (
              <button
                key={dir.id}
                type="button"
                onClick={() => handleSelectDirector(dir.id, dir.query)}
                className={`group flex flex-col justify-between rounded-2xl bg-gradient-to-br ${dir.gradient} border p-3.5 text-left transition hover:scale-[1.02] ${
                  selected
                    ? 'border-violet-highlight shadow-glow-sm'
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                <p className="font-display text-sm font-bold text-white leading-snug line-clamp-2">
                  {dir.name}
                </p>
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-200/80">
                  {dir.role}
                </p>
              </button>
            );
          })}
        </div>

        {activeDirector && (
          <div className="mt-4 rounded-2xl bg-obsidian border border-violet-brand/25 p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="font-display text-base font-semibold text-white">
                {activeDirector.name} — Top Songs
              </p>
              <button
                type="button"
                onClick={() => setActiveDirectorId(null)}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Close
              </button>
            </div>
            {directorLoading ? (
              <div className="flex h-32 items-center justify-center">
                <BrandLoader size="sm" label={`Loading ${activeDirector.name}...`} />
              </div>
            ) : directorTracks.length > 0 ? (
              <div className="space-y-0.5">
                {directorTracks.slice(0, 15).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    isActive={currentTrack?.id === track.id}
                    isPlaying={isPlaying}
                    onPlay={(tr) => playTrack(tr, directorTracks)}
                    onOpenMenu={onOpenTrackMenu}
                  />
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-xs text-zinc-400">
                No tracks returned. Try refreshing in a moment.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Mood Mixes */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <Sparkles size={18} className="text-violet-highlight" />
            Mood Mixes
          </h2>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
          {MOODS.map((mood) => (
            <button
              key={mood.id}
              type="button"
              onClick={() => {
                setActiveMood(mood.id);
                const list = feed?.moods[mood.id] ?? [];
                if (list.length > 0) playTrack(list[0], list);
                else onBrowseMood(mood.id);
              }}
              className={`group relative flex h-32 w-48 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${mood.gradient} border border-white/10 p-4 text-left transition hover:scale-[1.02] hover:border-white/25`}
            >
              <div>
                <p className="font-display text-lg font-bold text-white">{mood.label}</p>
                <p className="mt-0.5 text-[11px] text-zinc-300/90">{mood.subtitle}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-200/80">
                  {(feed?.moods[mood.id] ?? []).length} tracks
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 backdrop-blur-md text-white transition group-hover:bg-brand-gradient">
                  <Play size={14} className="fill-white ml-0.5" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {moodTracks.length > 0 && (
          <div className="mt-3 rounded-2xl bg-obsidian border border-white/[0.06] p-2">
            {moodTracks.slice(0, 5).map((t) => (
              <TrackRow
                key={t.id}
                track={t}
                isActive={currentTrack?.id === t.id}
                isPlaying={isPlaying}
                onPlay={(tr) => playTrack(tr, moodTracks)}
                onOpenMenu={onOpenTrackMenu}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">Recently Played</h2>
          <div className="flex gap-3.5 overflow-x-auto scrollbar-none pb-2">
            {recentlyPlayed.slice(0, 10).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, recentlyPlayed)}
                className="group w-36 shrink-0 text-left"
              >
                <div className="relative overflow-hidden rounded-2xl">
                  <Artwork
                    src={track.artworkUrl}
                    alt={track.title}
                    className="aspect-square w-36"
                    rounded="rounded-2xl"
                  />
                  <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-white opacity-0 shadow-glow-sm transition group-hover:opacity-100">
                    <Play size={15} className="fill-white ml-0.5" />
                  </span>
                </div>
                <p className="mt-2 truncate text-sm font-medium text-white">{track.title}</p>
                <p className="truncate text-xs text-zinc-400">{track.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Now */}
      {trending.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">Trending Now</h2>
          <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2 space-y-0.5">
            {trending.slice(0, 10).map((track, idx) => (
              <TrackRow
                key={track.id}
                track={track}
                index={idx}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                onPlay={(tr) => playTrack(tr, trending)}
                onOpenMenu={onOpenTrackMenu}
              />
            ))}
          </div>
        </section>
      )}

      {/* New Releases */}
      {newReleases.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">New Releases</h2>
          <div className="flex gap-3.5 overflow-x-auto scrollbar-none pb-2">
            {newReleases.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, newReleases)}
                className="group w-40 shrink-0 text-left"
              >
                <div className="relative overflow-hidden rounded-2xl border border-white/[0.06]">
                  <Artwork
                    src={track.artworkUrl}
                    alt={track.title}
                    className="aspect-square w-40"
                    rounded="rounded-2xl"
                  />
                  <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-white opacity-0 shadow-glow-sm transition group-hover:opacity-100">
                    <Play size={15} className="fill-white ml-0.5" />
                  </span>
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-white">{track.title}</p>
                <p className="truncate text-xs text-zinc-400">{track.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Featured Playlists */}
      {playlists.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold text-white">
            Featured Playlists
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {playlists.slice(0, 8).map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onOpenPlaylist(pl)}
                className="group rounded-2xl bg-charcoal border border-white/[0.06] p-3 text-left transition hover:bg-elevated hover:border-violet-brand/30"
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
    </motion.div>
  );
};
