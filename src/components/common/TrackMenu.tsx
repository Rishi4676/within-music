import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Disc3,
  Heart,
  ListEnd,
  ListMusic,
  ListPlus,
  Plus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { Artwork } from './Artwork';
import { formatDuration } from '@/lib/constants';
import type { Track, UserPlaylist } from '@/types';

interface TrackMenuProps {
  track: Track | null;
  isLiked: boolean;
  playlists: UserPlaylist[];
  onClose: () => void;
  onToggleLike: (track: Track) => void;
  onPlayNext: (track: Track) => void;
  onAddToQueue: (track: Track) => void;
  onAddToPlaylist: (playlistId: string, track: Track) => void;
  onCreatePlaylistAndAdd: (name: string, track: Track) => void;
  onOpenArtist?: (artistId: string) => void;
  onOpenAlbum?: (albumId: string) => void;
  onRemoveFromPlaylist?: (track: Track) => void;
}

export const TrackMenu: React.FC<TrackMenuProps> = ({
  track,
  isLiked,
  playlists,
  onClose,
  onToggleLike,
  onPlayNext,
  onAddToQueue,
  onAddToPlaylist,
  onCreatePlaylistAndAdd,
  onOpenArtist,
  onOpenAlbum,
  onRemoveFromPlaylist,
}) => {
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [newName, setNewName] = useState('');

  const handleClose = () => {
    setShowPlaylists(false);
    setNewName('');
    onClose();
  };

  return (
    <AnimatePresence>
      {track && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-charcoal border border-white/10 p-4 safe-area-bottom shadow-2xl"
          >
            <div className="flex items-center gap-3 pb-3 mb-2 border-b border-white/10">
              <Artwork src={track.artworkUrl} alt={track.title} className="h-12 w-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">{track.title}</p>
                <p className="truncate text-xs text-zinc-400">
                  {formatDuration(track.duration)} · {track.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-300 hover:bg-white/10"
              >
                <X size={16} />
              </button>
            </div>

            {!showPlaylists ? (
              <div className="flex flex-col gap-1">
                <MenuButton
                  icon={
                    <Heart
                      size={18}
                      className={isLiked ? 'fill-violet-highlight text-violet-highlight' : ''}
                    />
                  }
                  label={isLiked ? 'Remove from Favorites' : 'Add to Favorites'}
                  onClick={() => {
                    onToggleLike(track);
                    handleClose();
                  }}
                />
                <MenuButton
                  icon={<ListMusic size={18} />}
                  label="Play Next"
                  onClick={() => {
                    onPlayNext(track);
                    handleClose();
                  }}
                />
                <MenuButton
                  icon={<ListEnd size={18} />}
                  label="Add to Queue"
                  onClick={() => {
                    onAddToQueue(track);
                    handleClose();
                  }}
                />
                <MenuButton
                  icon={<ListPlus size={18} />}
                  label="Add to Playlist"
                  onClick={() => setShowPlaylists(true)}
                />
                {track.artistId && onOpenArtist && (
                  <MenuButton
                    icon={<UserRound size={18} />}
                    label="View Artist"
                    onClick={() => {
                      onOpenArtist(track.artistId!);
                      handleClose();
                    }}
                  />
                )}
                {track.albumId && onOpenAlbum && (
                  <MenuButton
                    icon={<Disc3 size={18} />}
                    label="View Album"
                    onClick={() => {
                      onOpenAlbum(track.albumId!);
                      handleClose();
                    }}
                  />
                )}
                {onRemoveFromPlaylist && (
                  <MenuButton
                    icon={<Trash2 size={18} className="text-rose-400" />}
                    label="Remove from this Playlist"
                    danger
                    onClick={() => {
                      onRemoveFromPlaylist(track);
                      handleClose();
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="New playlist name..."
                    className="flex-1 rounded-xl bg-elevated border border-white/10 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newName.trim();
                      if (!trimmed) return;
                      onCreatePlaylistAndAdd(trimmed, track);
                      handleClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-3.5 py-2 text-sm font-semibold text-white"
                  >
                    <Plus size={16} />
                    Create
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto space-y-1">
                  {playlists.length === 0 ? (
                    <p className="py-4 text-center text-xs text-zinc-500">
                      No custom playlists yet. Create one above!
                    </p>
                  ) : (
                    playlists.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          onAddToPlaylist(pl.id, track);
                          handleClose();
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm text-white hover:bg-white/10"
                      >
                        <span className="truncate font-medium">{pl.name}</span>
                        <span className="text-xs text-zinc-400">{pl.tracks.length} tracks</span>
                      </button>
                    ))
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowPlaylists(false)}
                  className="w-full rounded-xl bg-white/5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
                >
                  Back
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const MenuButton: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}> = ({ icon, label, onClick, danger }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      danger
        ? 'text-rose-400 hover:bg-rose-500/10'
        : 'text-zinc-100 hover:bg-white/[0.07]'
    }`}
  >
    <span className="text-zinc-300">{icon}</span>
    <span>{label}</span>
  </button>
);
