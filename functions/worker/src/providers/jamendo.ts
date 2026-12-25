import type { OnlineMusicProvider } from './base';
import type { OnlineTrack, SearchResults } from '../types';

interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  album_id?: string;
  album_name?: string;
  album_image?: string;
  image?: string;
  audio: string;
  releasedate?: string;
}

interface JamendoResponse {
  results?: JamendoTrack[];
}

function mapTrack(t: JamendoTrack): OnlineTrack {
  return {
    id: `jamendo:${t.id}`,
    provider: 'jamendo',
    providerId: t.id,
    title: t.name,
    artist: t.artist_name,
    artistId: `jamendo:${t.artist_id}`,
    album: t.album_name,
    albumId: t.album_id ? `jamendo:${t.album_id}` : undefined,
    artworkUrl: t.album_image || t.image || '',
    duration: Math.max(0, Math.round(t.duration ?? 0)),
    streamUrl: t.audio,
    isPreview: false,
    releaseDate: t.releasedate,
  };
}

/**
 * Optional royalty-free full-length music provider powered by the Jamendo v3 API.
 * Automatically activates when JAMENDO_CLIENT_ID is configured as a Worker secret.
 */
export class JamendoProvider implements OnlineMusicProvider {
  readonly id = 'jamendo' as const;
  readonly enabled: boolean;
  private readonly clientId: string;

  constructor(clientId?: string) {
    this.clientId = (clientId ?? '').trim();
    this.enabled = this.clientId.length > 0;
  }

  async getTrending(limit = 16): Promise<OnlineTrack[]> {
    if (!this.enabled) return [];
    try {
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(
        this.clientId
      )}&format=json&limit=${limit}&order=popularity_week&audioformat=mp32`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return [];
      const json = (await res.json()) as JamendoResponse;
      return (json.results ?? []).filter((t) => Boolean(t.audio)).map(mapTrack);
    } catch {
      return [];
    }
  }

  async search(query: string, limit = 12): Promise<Partial<SearchResults>> {
    if (!this.enabled) return {};
    try {
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(
        this.clientId
      )}&format=json&limit=${limit}&search=${encodeURIComponent(query)}&audioformat=mp32`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return {};
      const json = (await res.json()) as JamendoResponse;
      return {
        tracks: (json.results ?? []).filter((t) => Boolean(t.audio)).map(mapTrack),
      };
    } catch {
      return {};
    }
  }

  async getStreamUrl(providerId: string): Promise<string | null> {
    if (!this.enabled) return null;
    try {
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(
        this.clientId
      )}&format=json&id=${encodeURIComponent(providerId)}&audioformat=mp32`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) return null;
      const json = (await res.json()) as JamendoResponse;
      return json.results?.[0]?.audio ?? null;
    } catch {
      return null;
    }
  }
}
