export type MusicProviderId = 'audius' | 'jamendo' | 'itunes' | 'deezer';

export type MoodId = 'calm' | 'focus' | 'workout' | 'chill' | 'late-night';

export type RepeatMode = 'off' | 'all' | 'one';

export type AudioQuality = 'auto' | 'high' | 'standard' | 'data-saver';

export type TabId = 'home' | 'search' | 'library' | 'settings';

export type RouteView =
  | { type: 'tab'; tab: TabId }
  | { type: 'artist'; id: string }
  | { type: 'album'; id: string }
  | { type: 'online-playlist'; id: string }
  | { type: 'user-playlist'; id: string }
  | { type: 'smart-collection'; kind: 'favorites' | 'recent-added' | 'most-played' | 'recently-played' };

export interface Track {
  id: string;
  provider: MusicProviderId;
  providerId: string;
  title: string;
  artist: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  artworkUrl: string;
  duration: number;
  streamUrl: string;
  isPreview: boolean;
  genre?: string;
  mood?: string;
  playCount?: number;
  releaseDate?: string;
  addedAt?: number;
}

export interface Artist {
  id: string;
  provider: MusicProviderId;
  providerId: string;
  name: string;
  handle?: string;
  imageUrl: string;
  bannerUrl?: string;
  bio?: string;
  followers?: number;
  trackCount?: number;
  verified?: boolean;
  followedAt?: number;
}

export interface Album {
  id: string;
  provider: MusicProviderId;
  providerId: string;
  title: string;
  artist: string;
  artistId?: string;
  artworkUrl: string;
  releaseDate?: string;
  trackCount?: number;
  genre?: string;
}

export interface OnlinePlaylist {
  id: string;
  provider: MusicProviderId;
  providerId: string;
  title: string;
  description?: string;
  creator: string;
  artworkUrl: string;
  trackCount: number;
  tracks?: Track[];
}

export interface UserPlaylist {
  id: string;
  name: string;
  description?: string;
  coverUrl?: string;
  tracks: Track[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  track: Track;
  playCount: number;
  playedAt: number;
  hourCounts?: Record<string, number>;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  createdAt: number;
}

export interface SearchResults {
  query: string;
  tracks: Track[];
  artists: Artist[];
  albums: Album[];
  playlists: OnlinePlaylist[];
}

export interface ArtistDetail {
  artist: Artist;
  topTracks: Track[];
  albums: Album[];
}

export interface AlbumDetail {
  album: Album;
  tracks: Track[];
}

export interface LyricsResult {
  found: boolean;
  plainLyrics?: string;
  syncedLyrics?: string;
  source?: string;
}

export interface HomeFeed {
  trending: Track[];
  quickPicks: Track[];
  newReleases: Track[];
  tamil?: Track[];
  tamilTrending?: Track[];
  tamilOldGold?: Track[];
  updatedAt?: number;
  featuredPlaylists: OnlinePlaylist[];
  moods: Record<MoodId, Track[]>;
}

export interface AppSettings {
  autoplayQueue: boolean;
  audioQuality: AudioQuality;
  rememberLastTab: boolean;
  lastTab: TabId;
  notificationsEnabled: boolean;
  preferredMoods: MoodId[];
  peakHourOverride: number | null;
}

export interface MaintenanceConfig {
  enabled: boolean;
  title?: string;
  message?: string;
  estimatedEnd?: string;
  minVersion?: string;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  isGuest: boolean;
}
