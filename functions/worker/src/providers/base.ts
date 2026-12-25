import type {
  AlbumDetail,
  ArtistDetail,
  MusicProviderId,
  OnlinePlaylist,
  OnlineTrack,
  SearchResults,
} from '../types';

export interface OnlineMusicProvider {
  readonly id: MusicProviderId;
  readonly enabled: boolean;
  getTrending(limit?: number, genre?: string): Promise<OnlineTrack[]>;
  getFeaturedPlaylists?(limit?: number): Promise<OnlinePlaylist[]>;
  search(query: string, limit?: number): Promise<Partial<SearchResults>>;
  getTrack?(providerId: string): Promise<OnlineTrack | null>;
  getStreamUrl(providerId: string): Promise<string | null>;
  getArtist?(providerId: string): Promise<ArtistDetail | null>;
  getAlbum?(providerId: string): Promise<AlbumDetail | null>;
  getPlaylist?(providerId: string): Promise<OnlinePlaylist | null>;
}
