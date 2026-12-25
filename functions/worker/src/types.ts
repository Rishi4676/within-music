export type MusicProviderId = 'audius' | 'jamendo' | 'itunes' | 'deezer';

export interface OnlineTrack {
  id: string;
  provider: MusicProviderId;
  providerId: string;
  title: string;
  artist: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  artworkUrl: string;
  duration: number; // seconds
  streamUrl: string;
  isPreview: boolean;
  genre?: string;
  mood?: string;
  playCount?: number;
  releaseDate?: string;
}

export interface OnlineArtist {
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
}

export interface OnlineAlbum {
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
  tracks?: OnlineTrack[];
}

export interface SearchResults {
  query: string;
  tracks: OnlineTrack[];
  artists: OnlineArtist[];
  albums: OnlineAlbum[];
  playlists: OnlinePlaylist[];
}

export interface ArtistDetail {
  artist: OnlineArtist;
  topTracks: OnlineTrack[];
  albums: OnlineAlbum[];
}

export interface AlbumDetail {
  album: OnlineAlbum;
  tracks: OnlineTrack[];
}

export interface LyricsResult {
  found: boolean;
  plainLyrics?: string;
  syncedLyrics?: string;
  source?: string;
}

export interface HomeFeed {
  trending: OnlineTrack[];
  quickPicks: OnlineTrack[];
  newReleases: OnlineTrack[];
  tamil?: OnlineTrack[];
  tamilTrending?: OnlineTrack[];
  tamilOldGold?: OnlineTrack[];
  updatedAt?: number;
  featuredPlaylists: OnlinePlaylist[];
  moods: Record<string, OnlineTrack[]>;
}

export interface Env {
  ALLOWED_ORIGINS?: string;
  AUDIUS_APP_NAME?: string;
  JAMENDO_CLIENT_ID?: string;
  RATE_LIMIT_PER_MIN?: string;
}
