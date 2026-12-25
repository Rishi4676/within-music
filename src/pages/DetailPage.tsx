import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Edit3,
  Play,
  Shuffle,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Artwork } from '@/components/common/Artwork';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { TrackRow } from '@/components/common/TrackRow';
import { useLibrary } from '@/contexts/LibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { formatCount } from '@/lib/constants';
import { fetchAlbumDetail, fetchArtistDetail, fetchOnlinePlaylist } from '@/services/musicApi';
import type { AlbumDetail, ArtistDetail, OnlinePlaylist, RouteView, Track } from '@/types';

interface DetailPageProps {
  view: Exclude<RouteView, { type: 'tab' }>;
  onBack: () => void;
  onOpenAlbum: (id: string) => void;
  onOpenTrackMenu: (track: Track, removeHandler?: () => void) => void;
}

export const DetailPage: React.FC<DetailPageProps> = ({
  view,
  onBack,
  onOpenAlbum,
  onOpenTrackMenu,
}) => {
  const {
    favorites,
    recentlyAdded,
    mostPlayed,
    recentlyPlayed,
    playlists,
    isFollowing,
    toggleFollow,
    updatePlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTracks,
  } = useLibrary();
  const { currentTrack, isPlaying, playTrack } = usePlayer();

  const [loading, setLoading] = useState(false);
  const [artistDetail, setArtistDetail] = useState<ArtistDetail | null>(null);
  const [albumDetail, setAlbumDetail] = useState<AlbumDetail | null>(null);
  const [onlinePlaylist, setOnlinePlaylist] = useState<OnlinePlaylist | null>(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    let active = true;
    setArtistDetail(null);
    setAlbumDetail(null);
    setOnlinePlaylist(null);

    if (view.type === 'artist') {
      setLoading(true);
      fetchArtistDetail(view.id)
        .then((d) => active && setArtistDetail(d))
        .finally(() => active && setLoading(false));
    } else if (view.type === 'album') {
      setLoading(true);
      fetchAlbumDetail(view.id)
        .then((d) => active && setAlbumDetail(d))
        .finally(() => active && setLoading(false));
    } else if (view.type === 'online-playlist') {
      setLoading(true);
      fetchOnlinePlaylist(view.id)
        .then((d) => active && setOnlinePlaylist(d))
        .finally(() => active && setLoading(false));
    }

    return () => {
      active = false;
    };
  }, [view]);

  const playAll = (tracks: Track[]) => {
    if (tracks.length > 0) playTrack(tracks[0], tracks);
  };

  const shuffleAll = (tracks: Track[]) => {
    if (tracks.length === 0) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0], shuffled);
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <BrandLoader label="Loading details..." />
      </div>
    );
  }

  // Artist view
  if (view.type === 'artist') {
    if (!artistDetail) {
      return (
        <EmptyDetail onBack={onBack} message="Artist details are unavailable right now." />
      );
    }
    const { artist, topTracks, albums } = artistDetail;
    const following = isFollowing(artist.id);
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <BackButton onBack={onBack} />
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-brand/25 via-charcoal to-blue-brand/20 border border-white/10 p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5">
            <Artwork
              src={artist.imageUrl}
              alt={artist.name}
              className="h-32 w-32 shadow-2xl border border-white/15"
              rounded="rounded-full"
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-highlight">
                Artist
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
                {artist.name}
              </h1>
              <p className="mt-1 text-xs text-zinc-300">
                {artist.followers ? `${formatCount(artist.followers)} followers` : ''}
                {artist.trackCount ? ` · ${artist.trackCount} releases` : ''}
              </p>
              {artist.bio && (
                <p className="mt-2 line-clamp-2 max-w-2xl text-xs text-zinc-400">{artist.bio}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <ActionButtons
                  onPlayAll={() => playAll(topTracks)}
                  onShuffle={() => shuffleAll(topTracks)}
                />
                <button
                  type="button"
                  onClick={() => toggleFollow(artist)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold border transition ${
                    following
                      ? 'bg-violet-brand/20 border-violet-brand/50 text-violet-highlight'
                      : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                  }`}
                >
                  {following ? <UserCheck size={15} /> : <UserPlus size={15} />}
                  {following ? 'Following' : 'Follow'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {topTracks.length > 0 && (
          <section>
            <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Top Tracks</h2>
            <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2">
              {topTracks.map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  index={i}
                  isActive={currentTrack?.id === t.id}
                  isPlaying={isPlaying}
                  onPlay={(tr) => playTrack(tr, topTracks)}
                  onOpenMenu={(tr) => onOpenTrackMenu(tr)}
                />
              ))}
            </div>
          </section>
        )}

        {albums.length > 0 && (
          <section>
            <h2 className="mb-2.5 font-display text-lg font-semibold text-white">Albums</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {albums.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onOpenAlbum(al.id)}
                  className="rounded-2xl bg-charcoal border border-white/[0.06] p-3 text-left transition hover:bg-elevated"
                >
                  <Artwork src={al.artworkUrl} alt={al.title} className="aspect-square w-full" />
                  <p className="mt-2 truncate text-sm font-semibold text-white">{al.title}</p>
                  <p className="text-xs text-zinc-400">{al.releaseDate?.slice(0, 4)}</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </motion.div>
    );
  }

  // Album view
  if (view.type === 'album') {
    if (!albumDetail) return <EmptyDetail onBack={onBack} message="Album unavailable." />;
    const { album, tracks } = albumDetail;
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <BackButton onBack={onBack} />
        <HeaderCard
          tag="Album"
          title={album.title}
          subtitle={`${album.artist}${album.releaseDate ? ` · ${album.releaseDate.slice(0, 4)}` : ''} · ${tracks.length} tracks`}
          artworkUrl={album.artworkUrl}
          onPlayAll={() => playAll(tracks)}
          onShuffle={() => shuffleAll(tracks)}
        />
        <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2">
          {tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i}
              isActive={currentTrack?.id === t.id}
              isPlaying={isPlaying}
              onPlay={(tr) => playTrack(tr, tracks)}
              onOpenMenu={(tr) => onOpenTrackMenu(tr)}
            />
          ))}
        </div>
      </motion.div>
    );
  }

  // Online Playlist view
  if (view.type === 'online-playlist') {
    if (!onlinePlaylist) return <EmptyDetail onBack={onBack} message="Playlist unavailable." />;
    const tracks = onlinePlaylist.tracks ?? [];
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <BackButton onBack={onBack} />
        <HeaderCard
          tag="Playlist"
          title={onlinePlaylist.title}
          subtitle={`${onlinePlaylist.creator} · ${tracks.length} tracks`}
          description={onlinePlaylist.description}
          artworkUrl={onlinePlaylist.artworkUrl}
          onPlayAll={() => playAll(tracks)}
          onShuffle={() => shuffleAll(tracks)}
        />
        <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2">
          {tracks.map((t, i) => (
            <TrackRow
              key={t.id}
              track={t}
              index={i}
              isActive={currentTrack?.id === t.id}
              isPlaying={isPlaying}
              onPlay={(tr) => playTrack(tr, tracks)}
              onOpenMenu={(tr) => onOpenTrackMenu(tr)}
            />
          ))}
        </div>
      </motion.div>
    );
  }

  // User Custom Playlist view
  if (view.type === 'user-playlist') {
    const playlist = playlists.find((p) => p.id === view.id);
    if (!playlist) return <EmptyDetail onBack={onBack} message="Playlist was deleted." />;

    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="flex items-center justify-between">
          <BackButton onBack={onBack} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditName(playlist.name);
                setEditing((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
            >
              <Edit3 size={13} />
              Rename
            </button>
            <button
              type="button"
              onClick={() => {
                deletePlaylist(playlist.id);
                onBack();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/20"
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editName.trim()) updatePlaylist(playlist.id, { name: editName.trim() });
              setEditing(false);
            }}
            className="flex gap-2"
          >
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="flex-1 rounded-xl bg-elevated border border-violet-brand/40 px-3 py-2 text-sm text-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
            >
              <Check size={14} />
              Save
            </button>
          </form>
        )}

        <HeaderCard
          tag="Your Playlist"
          title={playlist.name}
          subtitle={`${playlist.tracks.length} tracks`}
          description={playlist.description}
          artworkUrl={playlist.coverUrl || playlist.tracks[0]?.artworkUrl}
          onPlayAll={() => playAll(playlist.tracks)}
          onShuffle={() => shuffleAll(playlist.tracks)}
        />

        {playlist.tracks.length === 0 ? (
          <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-8 text-center text-sm text-zinc-400">
            This playlist is empty. Add songs using the ⋮ menu anywhere in WITHIN.
          </div>
        ) : (
          <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2 space-y-0.5">
            {playlist.tracks.map((t, i) => (
              <div key={`${t.id}-${i}`} className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <TrackRow
                    track={t}
                    index={i}
                    isActive={currentTrack?.id === t.id}
                    isPlaying={isPlaying}
                    onPlay={(tr) => playTrack(tr, playlist.tracks)}
                    onOpenMenu={(tr) =>
                      onOpenTrackMenu(tr, () => removeTrackFromPlaylist(playlist.id, tr.id))
                    }
                  />
                </div>
                <div className="hidden sm:flex items-center gap-0.5 pr-1">
                  <button
                    type="button"
                    aria-label="Move up"
                    disabled={i === 0}
                    onClick={() => reorderPlaylistTracks(playlist.id, i, i - 1)}
                    className="p-1.5 text-zinc-500 hover:text-white disabled:opacity-25"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    disabled={i === playlist.tracks.length - 1}
                    onClick={() => reorderPlaylistTracks(playlist.id, i, i + 1)}
                    className="p-1.5 text-zinc-500 hover:text-white disabled:opacity-25"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  // Smart collection view
  const smartMap = {
    favorites: { title: 'Favorites', tracks: favorites },
    'recent-added': { title: 'Recently Added', tracks: recentlyAdded },
    'most-played': { title: 'Most Played', tracks: mostPlayed },
    'recently-played': { title: 'Recently Played', tracks: recentlyPlayed },
  };
  const info = smartMap[view.kind];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <BackButton onBack={onBack} />
      <HeaderCard
        tag="Smart Collection"
        title={info.title}
        subtitle={`${info.tracks.length} tracks`}
        artworkUrl={info.tracks[0]?.artworkUrl}
        onPlayAll={() => playAll(info.tracks)}
        onShuffle={() => shuffleAll(info.tracks)}
      />
      {info.tracks.length === 0 ? (
        <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-8 text-center text-sm text-zinc-400">
          Nothing here yet — start listening or liking tracks to build this collection.
        </div>
      ) : (
        <div className="rounded-2xl bg-obsidian border border-white/[0.06] p-2">
          {info.tracks.map((t, i) => (
            <TrackRow
              key={`${t.id}-${i}`}
              track={t}
              index={i}
              isActive={currentTrack?.id === t.id}
              isPlaying={isPlaying}
              onPlay={(tr) => playTrack(tr, info.tracks)}
              onOpenMenu={(tr) => onOpenTrackMenu(tr)}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
};

const BackButton: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <button
    type="button"
    onClick={onBack}
    className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white"
  >
    <ArrowLeft size={15} />
    Back
  </button>
);

const ActionButtons: React.FC<{ onPlayAll: () => void; onShuffle: () => void }> = ({
  onPlayAll,
  onShuffle,
}) => (
  <>
    <button
      type="button"
      onClick={onPlayAll}
      className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-5 py-2 text-xs font-semibold text-white shadow-glow-sm hover:brightness-110"
    >
      <Play size={14} className="fill-white" />
      Play All
    </button>
    <button
      type="button"
      onClick={onShuffle}
      className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
    >
      <Shuffle size={14} />
      Shuffle
    </button>
  </>
);

const HeaderCard: React.FC<{
  tag: string;
  title: string;
  subtitle: string;
  description?: string;
  artworkUrl?: string;
  onPlayAll: () => void;
  onShuffle: () => void;
}> = ({ tag, title, subtitle, description, artworkUrl, onPlayAll, onShuffle }) => (
  <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 rounded-3xl bg-gradient-to-br from-violet-brand/25 via-charcoal to-blue-brand/15 border border-white/10 p-6">
    <Artwork
      src={artworkUrl}
      alt={title}
      className="h-36 w-36 shadow-2xl border border-white/10"
      rounded="rounded-2xl"
      fallbackIconSize={40}
    />
    <div className="min-w-0 flex-1 text-center sm:text-left">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-highlight">
        {tag}
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold text-white">{title}</h1>
      <p className="mt-1 text-xs text-zinc-300">{subtitle}</p>
      {description && (
        <p className="mt-2 line-clamp-2 max-w-2xl text-xs text-zinc-400">{description}</p>
      )}
      <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2.5">
        <ActionButtons onPlayAll={onPlayAll} onShuffle={onShuffle} />
      </div>
    </div>
  </div>
);

const EmptyDetail: React.FC<{ onBack: () => void; message: string }> = ({ onBack, message }) => (
  <div className="space-y-4">
    <BackButton onBack={onBack} />
    <div className="rounded-2xl bg-charcoal border border-white/10 p-10 text-center text-sm text-zinc-400">
      {message}
    </div>
  </div>
);
