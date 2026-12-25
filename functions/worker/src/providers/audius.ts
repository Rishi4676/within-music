import type { OnlineMusicProvider } from './base';
import type {
  ArtistDetail,
  OnlineArtist,
  OnlinePlaylist,
  OnlineTrack,
  SearchResults,
} from '../types';

const FALLBACK_AUDIUS_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://api.audius.co',
  'https://audius-discovery-1.cultur3stake.com',
];

let cachedHost: { host: string; expiresAt: number } | null = null;

interface AudiusArtwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

interface AudiusUser {
  id: string;
  name: string;
  handle: string;
  bio?: string;
  follower_count?: number;
  track_count?: number;
  is_verified?: boolean;
  profile_picture?: AudiusArtwork;
  cover_photo?: { '640x'?: string; '2000x'?: string };
}

interface AudiusTrack {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  mood?: string;
  play_count?: number;
  release_date?: string;
  artwork?: AudiusArtwork;
  user?: AudiusUser;
  is_streamable?: boolean;
}

interface AudiusPlaylist {
  id: string;
  playlist_name: string;
  description?: string;
  artwork?: AudiusArtwork;
  user?: AudiusUser;
  track_count?: number;
  tracks?: AudiusTrack[];
}

function pickArtwork(art?: AudiusArtwork): string {
  return art?.['480x480'] || art?.['1000x1000'] || art?.['150x150'] || '';
}

async function resolveAudiusHost(): Promise<string> {
  if (cachedHost && Date.now() < cachedHost.expiresAt) {
    return cachedHost.host;
  }
  try {
    const res = await fetch('https://api.audius.co', {
      signal: AbortSignal.timeout(3500),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      const host = json.data?.find((h) => h.startsWith('https://'));
      if (host) {
        cachedHost = { host: host.replace(/\/$/, ''), expiresAt: Date.now() + 10 * 60_000 };
        return cachedHost.host;
      }
    }
  } catch {
    // Fallback to static host list
  }
  return FALLBACK_AUDIUS_HOSTS[0];
}

function mapTrack(t: AudiusTrack, host: string, appName: string): OnlineTrack {
  return {
    id: `audius:${t.id}`,
    provider: 'audius',
    providerId: t.id,
    title: t.title || 'Untitled',
    artist: t.user?.name || 'Unknown Artist',
    artistId: t.user?.id ? `audius:${t.user.id}` : undefined,
    artworkUrl: pickArtwork(t.artwork) || pickArtwork(t.user?.profile_picture),
    duration: Math.max(0, Math.round(t.duration ?? 0)),
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=${encodeURIComponent(appName)}`,
    isPreview: false,
    genre: t.genre,
    mood: t.mood,
    playCount: t.play_count ?? 0,
    releaseDate: t.release_date,
  };
}

function mapArtist(u: AudiusUser): OnlineArtist {
  return {
    id: `audius:${u.id}`,
    provider: 'audius',
    providerId: u.id,
    name: u.name,
    handle: u.handle,
    imageUrl: pickArtwork(u.profile_picture),
    bannerUrl: u.cover_photo?.['2000x'] || u.cover_photo?.['640x'],
    bio: u.bio,
    followers: u.follower_count ?? 0,
    trackCount: u.track_count ?? 0,
    verified: Boolean(u.is_verified),
  };
}

function mapPlaylist(p: AudiusPlaylist, host: string, appName: string): OnlinePlaylist {
  return {
    id: `audius:${p.id}`,
    provider: 'audius',
    providerId: p.id,
    title: p.playlist_name,
    description: p.description,
    creator: p.user?.name || 'Audius Curator',
    artworkUrl: pickArtwork(p.artwork) || pickArtwork(p.tracks?.[0]?.artwork),
    trackCount: p.track_count ?? p.tracks?.length ?? 0,
    tracks: p.tracks?.map((t) => mapTrack(t, host, appName)),
  };
}

export class AudiusProvider implements OnlineMusicProvider {
  readonly id = 'audius' as const;
  readonly enabled = true;
  private readonly appName: string;

  constructor(appName = 'WITHIN_MUSIC_APP') {
    this.appName = appName;
  }

  private async request<T>(path: string): Promise<{ data: T | null; host: string }> {
    const primaryHost = await resolveAudiusHost();
    const candidates = [primaryHost, ...FALLBACK_AUDIUS_HOSTS.filter((h) => h !== primaryHost)];
    const sep = path.includes('?') ? '&' : '?';

    for (const host of candidates) {
      try {
        const res = await fetch(`${host}${path}${sep}app_name=${encodeURIComponent(this.appName)}`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(5500),
        });
        if (!res.ok) continue;
        const json = (await res.json()) as { data?: T };
        if (json.data !== undefined) {
          cachedHost = { host, expiresAt: Date.now() + 10 * 60_000 };
          return { data: json.data, host };
        }
      } catch {
        // Try next discovery node
      }
    }
    return { data: null, host: primaryHost };
  }

  async getTrending(limit = 20, genre?: string): Promise<OnlineTrack[]> {
    const params = new URLSearchParams({ time: 'week' });
    if (genre && genre !== 'All') params.set('genre', genre);
    const { data, host } = await this.request<AudiusTrack[]>(`/v1/tracks/trending?${params.toString()}`);
    if (!data) return [];
    return data
      .filter((t) => t.id && t.title && t.is_streamable !== false)
      .slice(0, limit)
      .map((t) => mapTrack(t, host, this.appName));
  }

  async getFeaturedPlaylists(limit = 10): Promise<OnlinePlaylist[]> {
    const { data, host } = await this.request<AudiusPlaylist[]>('/v1/playlists/trending?time=week');
    if (!data) return [];
    return data.slice(0, limit).map((p) => mapPlaylist(p, host, this.appName));
  }

  async search(query: string, limit = 16): Promise<Partial<SearchResults>> {
    const encoded = encodeURIComponent(query);
    const [tracksRes, usersRes, playlistsRes] = await Promise.all([
      this.request<AudiusTrack[]>(`/v1/tracks/search?query=${encoded}`),
      this.request<AudiusUser[]>(`/v1/users/search?query=${encoded}`),
      this.request<AudiusPlaylist[]>(`/v1/playlists/search?query=${encoded}`),
    ]);

    return {
      tracks: (tracksRes.data ?? [])
        .filter((t) => t.id && t.is_streamable !== false)
        .slice(0, limit)
        .map((t) => mapTrack(t, tracksRes.host, this.appName)),
      artists: (usersRes.data ?? []).slice(0, 8).map(mapArtist),
      playlists: (playlistsRes.data ?? [])
        .slice(0, 8)
        .map((p) => mapPlaylist(p, playlistsRes.host, this.appName)),
    };
  }

  async getTrack(providerId: string): Promise<OnlineTrack | null> {
    const { data, host } = await this.request<AudiusTrack>(`/v1/tracks/${encodeURIComponent(providerId)}`);
    if (!data || !data.id) return null;
    return mapTrack(data, host, this.appName);
  }

  async getStreamUrl(providerId: string): Promise<string | null> {
    const host = await resolveAudiusHost();
    return `${host}/v1/tracks/${encodeURIComponent(providerId)}/stream?app_name=${encodeURIComponent(this.appName)}`;
  }

  async getArtist(providerId: string): Promise<ArtistDetail | null> {
    const [userRes, tracksRes] = await Promise.all([
      this.request<AudiusUser>(`/v1/users/${encodeURIComponent(providerId)}`),
      this.request<AudiusTrack[]>(`/v1/users/${encodeURIComponent(providerId)}/tracks?sort=plays&limit=20`),
    ]);
    if (!userRes.data || !userRes.data.id) return null;
    return {
      artist: mapArtist(userRes.data),
      topTracks: (tracksRes.data ?? [])
        .filter((t) => t.id && t.is_streamable !== false)
        .map((t) => mapTrack(t, tracksRes.host, this.appName)),
      albums: [],
    };
  }

  async getPlaylist(providerId: string): Promise<OnlinePlaylist | null> {
    const { data, host } = await this.request<AudiusPlaylist[]>(
      `/v1/playlists/${encodeURIComponent(providerId)}`
    );
    const playlist = Array.isArray(data) ? data[0] : (data as unknown as AudiusPlaylist | null);
    if (!playlist || !playlist.id) return null;
    const tracksRes = await this.request<AudiusTrack[]>(
      `/v1/playlists/${encodeURIComponent(providerId)}/tracks`
    );
    const mapped = mapPlaylist(playlist, host, this.appName);
    if (tracksRes.data) {
      mapped.tracks = tracksRes.data
        .filter((t) => t.id && t.is_streamable !== false)
        .map((t) => mapTrack(t, tracksRes.host, this.appName));
      mapped.trackCount = mapped.tracks.length;
    }
    return mapped;
  }
}
