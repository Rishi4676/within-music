import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { DEFAULT_SETTINGS } from '@/lib/constants';
import type {
  AppSettings,
  Artist,
  HistoryEntry,
  MaintenanceConfig,
  SearchHistoryItem,
  Track,
  UserPlaylist,
} from '@/types';

const LS_PREFIX = 'within_guest_v1_';

function safeId(raw: string): string {
  return encodeURIComponent(raw).replace(/[.%#$/[\]]/g, '_');
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export interface UserLibraryData {
  likes: Track[];
  playlists: UserPlaylist[];
  follows: Artist[];
  history: HistoryEntry[];
  searches: SearchHistoryItem[];
  settings: AppSettings;
}

export async function loadGuestData(): Promise<UserLibraryData> {
  return {
    likes: readLocal<Track[]>('likes', []),
    playlists: readLocal<UserPlaylist[]>('playlists', []),
    follows: readLocal<Artist[]>('follows', []),
    history: readLocal<HistoryEntry[]>('history', []),
    searches: readLocal<SearchHistoryItem[]>('searches', []),
    settings: { ...DEFAULT_SETTINGS, ...readLocal<Partial<AppSettings>>('settings', {}) },
  };
}

export function saveGuestData(partial: Partial<UserLibraryData>): void {
  if (partial.likes) writeLocal('likes', partial.likes);
  if (partial.playlists) writeLocal('playlists', partial.playlists);
  if (partial.follows) writeLocal('follows', partial.follows);
  if (partial.history) writeLocal('history', partial.history);
  if (partial.searches) writeLocal('searches', partial.searches);
  if (partial.settings) writeLocal('settings', partial.settings);
}

export async function loadUserData(uid: string): Promise<UserLibraryData> {
  if (!db) return loadGuestData();

  try {
    const [likesSnap, playlistsSnap, followsSnap, historySnap, searchesSnap, prefsSnap] =
      await Promise.all([
        getDocs(collection(db, 'users', uid, 'likes')),
        getDocs(collection(db, 'users', uid, 'playlists')),
        getDocs(collection(db, 'users', uid, 'follows')),
        getDocs(collection(db, 'users', uid, 'history')),
        getDocs(collection(db, 'users', uid, 'searches')),
        getDocs(collection(db, 'users', uid, 'preferences')),
      ]);

    const likes = likesSnap.docs
      .map((d) => d.data() as Track)
      .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));

    const playlists = playlistsSnap.docs
      .map((d) => d.data() as UserPlaylist)
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));

    const follows = followsSnap.docs
      .map((d) => d.data() as Artist)
      .sort((a, b) => (b.followedAt ?? 0) - (a.followedAt ?? 0));

    const history = historySnap.docs
      .map((d) => d.data() as HistoryEntry)
      .sort((a, b) => (b.playedAt ?? 0) - (a.playedAt ?? 0));

    const searches = searchesSnap.docs
      .map((d) => d.data() as SearchHistoryItem)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 15);

    const appPrefDoc = prefsSnap.docs.find((d) => d.id === 'app');
    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(appPrefDoc?.data() as Partial<AppSettings> | undefined),
    };

    return { likes, playlists, follows, history, searches, settings };
  } catch (err) {
    console.warn('WITHIN: Failed to read Firestore user library, using local cache.', err);
    return loadGuestData();
  }
}

export async function upsertLike(uid: string | null, track: Track): Promise<void> {
  if (!uid || !db) return;
  await setDoc(
    doc(db, 'users', uid, 'likes', safeId(track.id)),
    stripUndefined({ ...track, addedAt: track.addedAt ?? Date.now() })
  );
}

export async function removeLike(uid: string | null, trackId: string): Promise<void> {
  if (!uid || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'likes', safeId(trackId)));
}

export async function upsertPlaylist(uid: string | null, playlist: UserPlaylist): Promise<void> {
  if (!uid || !db) return;
  await setDoc(doc(db, 'users', uid, 'playlists', safeId(playlist.id)), stripUndefined(playlist));
}

export async function removePlaylist(uid: string | null, playlistId: string): Promise<void> {
  if (!uid || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'playlists', safeId(playlistId)));
}

export async function upsertFollow(uid: string | null, artist: Artist): Promise<void> {
  if (!uid || !db) return;
  await setDoc(
    doc(db, 'users', uid, 'follows', safeId(artist.id)),
    stripUndefined({ ...artist, followedAt: artist.followedAt ?? Date.now() })
  );
}

export async function removeFollow(uid: string | null, artistId: string): Promise<void> {
  if (!uid || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'follows', safeId(artistId)));
}

export async function upsertHistory(uid: string | null, entry: HistoryEntry): Promise<void> {
  if (!uid || !db) return;
  await setDoc(doc(db, 'users', uid, 'history', safeId(entry.track.id)), stripUndefined(entry));
}

export async function upsertSearch(uid: string | null, item: SearchHistoryItem): Promise<void> {
  if (!uid || !db) return;
  await setDoc(doc(db, 'users', uid, 'searches', safeId(item.id)), stripUndefined(item));
}

export async function removeSearch(uid: string | null, id: string): Promise<void> {
  if (!uid || !db) return;
  await deleteDoc(doc(db, 'users', uid, 'searches', safeId(id)));
}

export async function saveSettings(uid: string | null, settings: AppSettings): Promise<void> {
  if (!uid || !db) {
    writeLocal('settings', settings);
    return;
  }
  await setDoc(doc(db, 'users', uid, 'preferences', 'app'), stripUndefined(settings), { merge: true });
}

export function subscribeMaintenanceConfig(
  callback: (config: MaintenanceConfig) => void
): Unsubscribe {
  if (!db) {
    callback({ enabled: false });
    return () => {};
  }
  return onSnapshot(
    doc(db, 'config', 'app'),
    (snap) => {
      if (!snap.exists()) {
        callback({ enabled: false });
        return;
      }
      const data = snap.data() as Partial<MaintenanceConfig>;
      callback({
        enabled: Boolean(data.enabled),
        title: data.title,
        message: data.message,
        estimatedEnd: data.estimatedEnd,
        minVersion: data.minVersion,
      });
    },
    () => callback({ enabled: false })
  );
}
