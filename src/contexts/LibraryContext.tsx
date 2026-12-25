import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, predictPeakHour } from '@/lib/constants';
import { useAuth } from './AuthContext';
import {
  loadGuestData,
  loadUserData,
  removeFollow,
  removeLike,
  removePlaylist,
  removeSearch,
  saveGuestData,
  saveSettings as persistSettings,
  subscribeMaintenanceConfig,
  upsertFollow,
  upsertHistory,
  upsertLike,
  upsertPlaylist,
  upsertSearch,
} from '@/services/userStore';
import type {
  AppSettings,
  Artist,
  HistoryEntry,
  MaintenanceConfig,
  SearchHistoryItem,
  Track,
  UserPlaylist,
} from '@/types';

interface LibraryContextValue {
  likes: Track[];
  playlists: UserPlaylist[];
  follows: Artist[];
  history: HistoryEntry[];
  searches: SearchHistoryItem[];
  settings: AppSettings;
  maintenance: MaintenanceConfig;
  peakHour: number;
  loading: boolean;
  // Smart derived collections
  favorites: Track[];
  recentlyAdded: Track[];
  mostPlayed: Track[];
  recentlyPlayed: Track[];
  // Actions
  isLiked: (trackId: string) => boolean;
  toggleLike: (track: Track) => void;
  isFollowing: (artistId: string) => boolean;
  toggleFollow: (artist: Artist) => void;
  recordPlay: (track: Track) => void;
  addSearchHistory: (query: string) => void;
  removeSearchHistory: (id: string) => void;
  createPlaylist: (name: string, description?: string, initialTracks?: Track[]) => UserPlaylist;
  updatePlaylist: (playlistId: string, patch: { name?: string; description?: string }) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTracks: (playlistId: string, fromIdx: number, toIdx: number) => void;
  reorderPlaylists: (fromIdx: number, toIdx: number) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const uid = user && !user.isGuest ? user.uid : null;

  const [likes, setLikes] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [follows, setFollows] = useState<Artist[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [searches, setSearches] = useState<SearchHistoryItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({ enabled: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeMaintenanceConfig(setMaintenance);
    return unsub;
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const load = uid ? loadUserData(uid) : loadGuestData();
    load
      .then((data) => {
        if (!active) return;
        setLikes(data.likes);
        setPlaylists(data.playlists);
        setFollows(data.follows);
        setHistory(data.history);
        setSearches(data.searches);
        setSettings(data.settings);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [uid]);

  const likedIds = useMemo(() => new Set(likes.map((t) => t.id)), [likes]);
  const followIds = useMemo(() => new Set(follows.map((a) => a.id)), [follows]);

  const isLiked = useCallback((trackId: string) => likedIds.has(trackId), [likedIds]);
  const isFollowing = useCallback((artistId: string) => followIds.has(artistId), [followIds]);

  const toggleLike = useCallback(
    (track: Track) => {
      setLikes((prev) => {
        const exists = prev.some((t) => t.id === track.id);
        const next = exists
          ? prev.filter((t) => t.id !== track.id)
          : [{ ...track, addedAt: Date.now() }, ...prev];
        if (!uid) saveGuestData({ likes: next });
        return next;
      });
      if (uid) {
        if (likedIds.has(track.id)) {
          void removeLike(uid, track.id).catch(() => {});
        } else {
          void upsertLike(uid, { ...track, addedAt: Date.now() }).catch(() => {});
        }
      }
    },
    [uid, likedIds]
  );

  const toggleFollow = useCallback(
    (artist: Artist) => {
      setFollows((prev) => {
        const exists = prev.some((a) => a.id === artist.id);
        const next = exists
          ? prev.filter((a) => a.id !== artist.id)
          : [{ ...artist, followedAt: Date.now() }, ...prev];
        if (!uid) saveGuestData({ follows: next });
        return next;
      });
      if (uid) {
        if (followIds.has(artist.id)) {
          void removeFollow(uid, artist.id).catch(() => {});
        } else {
          void upsertFollow(uid, { ...artist, followedAt: Date.now() }).catch(() => {});
        }
      }
    },
    [uid, followIds]
  );

  const recordPlay = useCallback(
    (track: Track) => {
      const now = Date.now();
      const hourKey = String(new Date(now).getHours());
      let updatedEntry: HistoryEntry | null = null;

      setHistory((prev) => {
        const existing = prev.find((h) => h.track.id === track.id);
        const hourCounts = { ...(existing?.hourCounts ?? {}) };
        hourCounts[hourKey] = (hourCounts[hourKey] ?? 0) + 1;
        updatedEntry = {
          track,
          playCount: (existing?.playCount ?? 0) + 1,
          playedAt: now,
          hourCounts,
        };
        const rest = prev.filter((h) => h.track.id !== track.id);
        const next = [updatedEntry, ...rest].slice(0, 100);
        if (!uid) saveGuestData({ history: next });
        return next;
      });

      if (uid && updatedEntry) {
        void upsertHistory(uid, updatedEntry).catch(() => {});
      }
    },
    [uid]
  );

  const addSearchHistory = useCallback(
    (rawQuery: string) => {
      const query = rawQuery.trim();
      if (!query) return;
      const item: SearchHistoryItem = {
        id: query.toLowerCase().replace(/\s+/g, '-').slice(0, 60),
        query,
        createdAt: Date.now(),
      };
      setSearches((prev) => {
        const next = [item, ...prev.filter((s) => s.id !== item.id)].slice(0, 12);
        if (!uid) saveGuestData({ searches: next });
        return next;
      });
      if (uid) void upsertSearch(uid, item).catch(() => {});
    },
    [uid]
  );

  const removeSearchHistory = useCallback(
    (id: string) => {
      setSearches((prev) => {
        const next = prev.filter((s) => s.id !== id);
        if (!uid) saveGuestData({ searches: next });
        return next;
      });
      if (uid) void removeSearch(uid, id).catch(() => {});
    },
    [uid]
  );

  const createPlaylist = useCallback(
    (name: string, description = '', initialTracks: Track[] = []): UserPlaylist => {
      const now = Date.now();
      const playlist: UserPlaylist = {
        id: `pl_${now}_${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim(),
        description: description.trim(),
        coverUrl: initialTracks[0]?.artworkUrl,
        tracks: initialTracks.map((t) => ({ ...t, addedAt: now })),
        createdAt: now,
        updatedAt: now,
      };
      setPlaylists((prev) => {
        const next = [playlist, ...prev];
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid) void upsertPlaylist(uid, playlist).catch(() => {});
      return playlist;
    },
    [uid]
  );

  const updatePlaylist = useCallback(
    (playlistId: string, patch: { name?: string; description?: string }) => {
      let updated: UserPlaylist | null = null;
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          updated = { ...pl, ...patch, updatedAt: Date.now() };
          return updated;
        });
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid && updated) void upsertPlaylist(uid, updated).catch(() => {});
    },
    [uid]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => {
        const next = prev.filter((pl) => pl.id !== playlistId);
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid) void removePlaylist(uid, playlistId).catch(() => {});
    },
    [uid]
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      let updated: UserPlaylist | null = null;
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.tracks.some((t) => t.id === track.id)) return pl;
          const tracks = [...pl.tracks, { ...track, addedAt: Date.now() }];
          updated = {
            ...pl,
            tracks,
            coverUrl: pl.coverUrl || track.artworkUrl,
            updatedAt: Date.now(),
          };
          return updated;
        });
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid && updated) void upsertPlaylist(uid, updated).catch(() => {});
    },
    [uid]
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId: string, trackId: string) => {
      let updated: UserPlaylist | null = null;
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const tracks = pl.tracks.filter((t) => t.id !== trackId);
          updated = {
            ...pl,
            tracks,
            coverUrl: tracks[0]?.artworkUrl,
            updatedAt: Date.now(),
          };
          return updated;
        });
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid && updated) void upsertPlaylist(uid, updated).catch(() => {});
    },
    [uid]
  );

  const reorderPlaylistTracks = useCallback(
    (playlistId: string, fromIdx: number, toIdx: number) => {
      let updated: UserPlaylist | null = null;
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (fromIdx < 0 || toIdx < 0 || fromIdx >= pl.tracks.length || toIdx >= pl.tracks.length) {
            return pl;
          }
          const tracks = [...pl.tracks];
          const [moved] = tracks.splice(fromIdx, 1);
          tracks.splice(toIdx, 0, moved);
          updated = { ...pl, tracks, updatedAt: Date.now() };
          return updated;
        });
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
      if (uid && updated) void upsertPlaylist(uid, updated).catch(() => {});
    },
    [uid]
  );

  const reorderPlaylists = useCallback(
    (fromIdx: number, toIdx: number) => {
      setPlaylists((prev) => {
        if (fromIdx < 0 || toIdx < 0 || fromIdx >= prev.length || toIdx >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        if (!uid) saveGuestData({ playlists: next });
        return next;
      });
    },
    [uid]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        void persistSettings(uid, next).catch(() => {});
        return next;
      });
    },
    [uid]
  );

  const recentlyAdded = useMemo(() => {
    const merged = [
      ...likes,
      ...playlists.flatMap((p) => p.tracks),
    ];
    const seen = new Set<string>();
    return merged
      .filter((t) => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0))
      .slice(0, 40);
  }, [likes, playlists]);

  const mostPlayed = useMemo(
    () =>
      [...history]
        .sort((a, b) => b.playCount - a.playCount || b.playedAt - a.playedAt)
        .map((h) => ({ ...h.track, playCount: h.playCount }))
        .slice(0, 40),
    [history]
  );

  const recentlyPlayed = useMemo(
    () =>
      [...history]
        .sort((a, b) => b.playedAt - a.playedAt)
        .map((h) => h.track)
        .slice(0, 40),
    [history]
  );

  const peakHour = useMemo(
    () => settings.peakHourOverride ?? predictPeakHour(history),
    [settings.peakHourOverride, history]
  );

  return (
    <LibraryContext.Provider
      value={{
        likes,
        playlists,
        follows,
        history,
        searches,
        settings,
        maintenance,
        peakHour,
        loading,
        favorites: likes,
        recentlyAdded,
        mostPlayed,
        recentlyPlayed,
        isLiked,
        toggleLike,
        isFollowing,
        toggleFollow,
        recordPlay,
        addSearchHistory,
        removeSearchHistory,
        createPlaylist,
        updatePlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
        reorderPlaylistTracks,
        reorderPlaylists,
        updateSettings,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
