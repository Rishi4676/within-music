import { API_BASE_URL } from '@/lib/constants';
import type {
  Album,
  AlbumDetail,
  Artist,
  ArtistDetail,
  HomeFeed,
  LyricsResult,
  OnlinePlaylist,
  SearchResults,
  Track,
} from '@/types';

const FALLBACK_AUDIUS_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://api.audius.co',
];
const APP_NAME = 'WITHIN_MUSIC_APP';

let resolvedAudiusHost: string | null = null;
const memoryCache = new Map<string, { value: unknown; expiresAt: number }>();

function cacheGet<T>(key: string): T | null {
  const hit = memoryCache.get(key);
  if (!hit || Date.now() > hit.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return hit.value as T;
}

function cacheSet<T>(key: string, value: T, ttlSeconds = 120): void {
  if (memoryCache.size > 120) {
    const first = memoryCache.keys().next().value;
    if (first) memoryCache.delete(first);
  }
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

async function workerFetch<T>(path: string): Promise<T | null> {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function getAudiusHost(): Promise<string> {
  if (resolvedAudiusHost) return resolvedAudiusHost;
  try {
    const res = await fetch('https://api.audius.co');
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      const host = json.data?.find((h) => h.startsWith('https://'));
      if (host) {
        resolvedAudiusHost = host.replace(/\/$/, '');
        return resolvedAudiusHost;
      }
    }
  } catch {
    // Use fallback host
  }
  resolvedAudiusHost = FALLBACK_AUDIUS_HOSTS[0];
  return resolvedAudiusHost;
}

interface RawAudiusArt {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

interface RawAudiusUser {
  id: string;
  name: string;
  handle: string;
  bio?: string;
  follower_count?: number;
  track_count?: number;
  is_verified?: boolean;
  profile_picture?: RawAudiusArt;
  cover_photo?: { '640x'?: string; '2000x'?: string };
}

interface RawAudiusTrack {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  mood?: string;
  play_count?: number;
  release_date?: string;
  artwork?: RawAudiusArt;
  user?: RawAudiusUser;
  is_streamable?: boolean;
}

interface RawAudiusPlaylist {
  id: string;
  playlist_name: string;
  description?: string;
  artwork?: RawAudiusArt;
  user?: RawAudiusUser;
  track_count?: number;
  tracks?: RawAudiusTrack[];
}

function pickArt(art?: RawAudiusArt): string {
  return art?.['480x480'] || art?.['1000x1000'] || art?.['150x150'] || '';
}

function mapAudiusTrack(t: RawAudiusTrack, host: string): Track {
  return {
    id: `audius:${t.id}`,
    provider: 'audius',
    providerId: t.id,
    title: t.title || 'Untitled',
    artist: t.user?.name || 'Unknown Artist',
    artistId: t.user?.id ? `audius:${t.user.id}` : undefined,
    artworkUrl: pickArt(t.artwork) || pickArt(t.user?.profile_picture),
    duration: Math.max(0, Math.round(t.duration ?? 0)),
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=${APP_NAME}`,
    isPreview: false,
    genre: t.genre,
    mood: t.mood,
    playCount: t.play_count ?? 0,
    releaseDate: t.release_date,
  };
}

function mapAudiusArtist(u: RawAudiusUser): Artist {
  return {
    id: `audius:${u.id}`,
    provider: 'audius',
    providerId: u.id,
    name: u.name,
    handle: u.handle,
    imageUrl: pickArt(u.profile_picture),
    bannerUrl: u.cover_photo?.['2000x'] || u.cover_photo?.['640x'],
    bio: u.bio,
    followers: u.follower_count ?? 0,
    trackCount: u.track_count ?? 0,
    verified: Boolean(u.is_verified),
  };
}

function mapAudiusPlaylist(p: RawAudiusPlaylist, host: string): OnlinePlaylist {
  return {
    id: `audius:${p.id}`,
    provider: 'audius',
    providerId: p.id,
    title: p.playlist_name,
    description: p.description,
    creator: p.user?.name || 'Audius Curator',
    artworkUrl: pickArt(p.artwork) || pickArt(p.tracks?.[0]?.artwork),
    trackCount: p.track_count ?? p.tracks?.length ?? 0,
    tracks: p.tracks?.map((t) => mapAudiusTrack(t, host)),
  };
}

async function audiusGet<T>(path: string): Promise<{ data: T | null; host: string }> {
  const primary = await getAudiusHost();
  const candidates = [primary, ...FALLBACK_AUDIUS_HOSTS.filter((h) => h !== primary)];
  const sep = path.includes('?') ? '&' : '?';

  for (const host of candidates) {
    try {
      const res = await fetch(`${host}${path}${sep}app_name=${APP_NAME}`);
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: T };
      resolvedAudiusHost = host;
      return { data: json.data ?? null, host };
    } catch {
      // Try fallback discovery node
    }
  }
  return { data: null, host: primary };
}

async function directItunesSearch(
  query: string,
  limit = 12,
  country = 'IN'
): Promise<{ tracks: Track[]; albums: Album[] }> {
  try {
    const encoded = encodeURIComponent(query);
    const [songRes, albumRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encoded}&country=${country}&entity=song&limit=${limit}`),
      fetch(`https://itunes.apple.com/search?term=${encoded}&country=${country}&entity=album&limit=8`),
    ]);
    const tracks: Track[] = [];
    const albums: Album[] = [];

    if (songRes.ok) {
      const json = (await songRes.json()) as { results?: Array<Record<string, unknown>> };
      for (const item of json.results ?? []) {
        const trackId = item.trackId as number | undefined;
        const previewUrl = item.previewUrl as string | undefined;
        if (!trackId || !previewUrl) continue;
        tracks.push({
          id: `itunes:${trackId}`,
          provider: 'itunes',
          providerId: String(trackId),
          title: String(item.trackName || 'Untitled'),
          artist: String(item.artistName || 'Unknown Artist'),
          artistId: item.artistId ? `itunes:${item.artistId}` : undefined,
          album: item.collectionName ? String(item.collectionName) : undefined,
          albumId: item.collectionId ? `itunes:${item.collectionId}` : undefined,
          artworkUrl: String(item.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
          duration: Math.round((Number(item.trackTimeMillis) || 30_000) / 1000),
          streamUrl: previewUrl,
          isPreview: true,
          genre: item.primaryGenreName ? String(item.primaryGenreName) : undefined,
          releaseDate: item.releaseDate ? String(item.releaseDate) : undefined,
        });
      }
    }

    if (albumRes.ok) {
      const json = (await albumRes.json()) as { results?: Array<Record<string, unknown>> };
      for (const item of json.results ?? []) {
        const collectionId = item.collectionId as number | undefined;
        if (!collectionId) continue;
        albums.push({
          id: `itunes:${collectionId}`,
          provider: 'itunes',
          providerId: String(collectionId),
          title: String(item.collectionName || 'Album'),
          artist: String(item.artistName || 'Unknown Artist'),
          artistId: item.artistId ? `itunes:${item.artistId}` : undefined,
          artworkUrl: String(item.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
          releaseDate: item.releaseDate ? String(item.releaseDate) : undefined,
          trackCount: item.trackCount ? Number(item.trackCount) : undefined,
          genre: item.primaryGenreName ? String(item.primaryGenreName) : undefined,
        });
      }
    }

    return { tracks, albums };
  } catch {
    return { tracks: [], albums: [] };
  }
}

interface RawItunesRssEntry {
  id?: { attributes?: { 'im:id'?: string } };
  'im:name'?: { label?: string };
  'im:artist'?: { label?: string };
  'im:collection'?: { 'im:name'?: { label?: string } };
  'im:image'?: Array<{ label?: string }>;
  'im:releaseDate'?: { label?: string };
  category?: { attributes?: { label?: string } };
  link?: Array<{ attributes?: { rel?: string; href?: string } }>;
}

/**
 * Live auto-updating Apple Music / iTunes India Tamil Top Songs chart.
 * Free, legal, zero API key required, updated daily by Apple Music India.
 */
export async function fetchTamilLiveChart(forceRefresh = false): Promise<Track[]> {
  if (!forceRefresh) {
    const cached = cacheGet<Track[]>('tamil:charts');
    if (cached) return cached;
  }

  const proxied = await workerFetch<{ tracks: Track[] }>('/api/tamil/charts');
  if (proxied && proxied.tracks.length > 0) {
    cacheSet('tamil:charts', proxied.tracks, 180);
    return proxied.tracks;
  }

  const rssUrls = [
    'https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1266/json', // Regional Indian
    'https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1262/json', // Indian
  ];

  const [rssResults, audiusTamil] = await Promise.all([
    Promise.all(
      rssUrls.map(async (u) => {
        try {
          const res = await fetch(u);
          if (!res.ok) return [] as RawItunesRssEntry[];
          const json = (await res.json()) as { feed?: { entry?: RawItunesRssEntry[] } };
          return json.feed?.entry ?? [];
        } catch {
          return [] as RawItunesRssEntry[];
        }
      })
    ),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/search?query=tamil'),
  ]);

  const seen = new Set<string>();
  const chartTracks: Track[] = [];

  for (const entries of rssResults) {
    for (const entry of entries) {
      const cat = entry.category?.attributes?.label || '';
      if (!/tamil/i.test(cat)) continue;
      const trackId = entry.id?.attributes?.['im:id'];
      const previewUrl = entry.link?.find(
        (l) => l.attributes?.rel === 'enclosure' && l.attributes?.href
      )?.attributes?.href;
      if (!trackId || !previewUrl || seen.has(`itunes:${trackId}`)) continue;
      seen.add(`itunes:${trackId}`);

      const imgs = entry['im:image'] ?? [];
      const rawImg = imgs[imgs.length - 1]?.label || '';

      chartTracks.push({
        id: `itunes:${trackId}`,
        provider: 'itunes',
        providerId: trackId,
        title: entry['im:name']?.label || 'Untitled',
        artist: entry['im:artist']?.label || 'Tamil Artist',
        album: entry['im:collection']?.['im:name']?.label,
        artworkUrl: rawImg.replace(/\d+x\d+bb(\.\w+)$/, '600x600bb$1'),
        duration: 30,
        streamUrl: previewUrl,
        isPreview: true,
        genre: 'Tamil',
        releaseDate: entry['im:releaseDate']?.label,
      });
    }
  }

  const audiusTracks = (audiusTamil.data ?? [])
    .filter((t) => t.id && t.is_streamable !== false)
    .slice(0, 12)
    .map((t) => mapAudiusTrack(t, audiusTamil.host))
    .filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

  const combined = [...chartTracks, ...audiusTracks];
  if (combined.length > 0) cacheSet('tamil:charts', combined, 180);
  return combined;
}

export async function fetchTamilSongs(query = 'tamil hits'): Promise<Track[]> {
  const clean = query.trim() || 'tamil hits';
  const cacheKey = `tamil:${clean.toLowerCase()}`;
  const cached = cacheGet<Track[]>(cacheKey);
  if (cached) return cached;

  const proxied = await workerFetch<{ tracks: Track[] }>(
    `/api/tamil?q=${encodeURIComponent(clean)}&limit=30`
  );
  if (proxied && proxied.tracks.length > 0) {
    cacheSet(cacheKey, proxied.tracks, 180);
    return proxied.tracks;
  }

  const audiusQuery = clean.toLowerCase().includes('tamil') ? clean : `${clean} tamil`;
  const [audiusRes, itunesRes] = await Promise.all([
    audiusGet<RawAudiusTrack[]>(`/v1/tracks/search?query=${encodeURIComponent(audiusQuery)}`),
    directItunesSearch(audiusQuery, 24, 'IN'),
  ]);

  const seen = new Set<string>();
  const combined = [
    ...(audiusRes.data ?? [])
      .filter((t) => t.id && t.is_streamable !== false)
      .slice(0, 14)
      .map((t) => mapAudiusTrack(t, audiusRes.host)),
    ...itunesRes.tracks,
  ].filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });

  if (combined.length > 0) cacheSet(cacheKey, combined, 180);
  return combined;
}

export async function fetchHomeFeed(forceRefresh = false): Promise<HomeFeed> {
  if (!forceRefresh) {
    const cached = cacheGet<HomeFeed>('home');
    if (cached) return cached;
  }

  const proxied = await workerFetch<HomeFeed>('/api/home');
  if (proxied && proxied.trending.length > 0) {
    cacheSet('home', proxied, 180);
    return proxied;
  }

  // Seamless direct Audius + Apple RSS India + iTunes India fallback when Worker isn't configured
  const [
    trendingRes,
    playlistRes,
    electronicRes,
    ambientRes,
    hiphopRes,
    lofiRes,
    tamilChart,
    tamilAudiusRes,
    tamilLofiRes,
    tamilOldAudiusRes,
    oldGoldRes,
    classic90sRes,
  ] = await Promise.all([
    audiusGet<RawAudiusTrack[]>('/v1/tracks/trending?time=week'),
    audiusGet<RawAudiusPlaylist[]>('/v1/playlists/trending?time=week'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/trending?time=week&genre=Electronic'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/trending?time=week&genre=Ambient'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/trending?time=week&genre=Hip-Hop%2FRap'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/trending?time=week&genre=Lo-Fi'),
    fetchTamilLiveChart(forceRefresh),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/search?query=tamil'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/search?query=tamil%20lofi'),
    audiusGet<RawAudiusTrack[]>('/v1/tracks/search?query=ilaiyaraaja'),
    directItunesSearch('ilaiyaraaja spb old tamil hits', 16, 'IN'),
    directItunesSearch('90s tamil classics a r rahman', 14, 'IN'),
  ]);

  const toTracks = (res: { data: RawAudiusTrack[] | null; host: string }, limit = 12) =>
    (res.data ?? [])
      .filter((t) => t.id && t.is_streamable !== false)
      .slice(0, limit)
      .map((t) => mapAudiusTrack(t, res.host));

  const dedupe = (list: Track[]) => {
    const seen = new Set<string>();
    return list.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });
  };

  const tamilTrending = dedupe([...tamilChart, ...toTracks(tamilAudiusRes, 14), ...toTracks(tamilLofiRes, 8)]);
  const tamilOldGold = dedupe([
    ...toTracks(tamilOldAudiusRes, 12),
    ...oldGoldRes.tracks,
    ...classic90sRes.tracks,
  ]);
  const tamil = dedupe([...tamilChart, ...toTracks(tamilAudiusRes, 14), ...tamilOldGold]);

  const trending = toTracks(trendingRes, 24);
  const electronic = toTracks(electronicRes, 10);
  const ambient = toTracks(ambientRes, 10);
  const hiphop = toTracks(hiphopRes, 10);
  const lofi = toTracks(lofiRes, 10);

  const feed: HomeFeed = {
    trending,
    quickPicks: [...tamilTrending.slice(0, 4), ...trending.slice(0, 4)].slice(0, 8),
    newReleases: [...tamilChart.slice(0, 8), ...trending.slice(8, 16)].slice(0, 14),
    tamil,
    tamilTrending,
    tamilOldGold,
    updatedAt: Date.now(),
    featuredPlaylists: (playlistRes.data ?? [])
      .slice(0, 8)
      .map((p) => mapAudiusPlaylist(p, playlistRes.host)),
    moods: {
      calm: ambient.slice(0, 8),
      focus: lofi.slice(0, 8),
      workout: [...electronic.slice(0, 4), ...hiphop.slice(0, 4)],
      chill: [...lofi.slice(0, 4), ...ambient.slice(0, 4)],
      'late-night': [...electronic.slice(4, 8), ...ambient.slice(0, 4)],
    },
  };

  if (feed.trending.length > 0 || tamil.length > 0) {
    cacheSet('home', feed, 180);
  }
  return feed;
}

export async function searchMusic(query: string): Promise<SearchResults> {
  const clean = query.trim();
  if (!clean) {
    return { query: '', tracks: [], artists: [], albums: [], playlists: [] };
  }

  const cacheKey = `search:${clean.toLowerCase()}`;
  const cached = cacheGet<SearchResults>(cacheKey);
  if (cached) return cached;

  const proxied = await workerFetch<SearchResults>(`/api/search?q=${encodeURIComponent(clean)}`);
  if (proxied) {
    cacheSet(cacheKey, proxied, 90);
    return proxied;
  }

  const encoded = encodeURIComponent(clean);
  const [tracksRes, usersRes, playlistsRes, itunes] = await Promise.all([
    audiusGet<RawAudiusTrack[]>(`/v1/tracks/search?query=${encoded}`),
    audiusGet<RawAudiusUser[]>(`/v1/users/search?query=${encoded}`),
    audiusGet<RawAudiusPlaylist[]>(`/v1/playlists/search?query=${encoded}`),
    directItunesSearch(clean),
  ]);

  const results: SearchResults = {
    query: clean,
    tracks: [
      ...(tracksRes.data ?? [])
        .filter((t) => t.id && t.is_streamable !== false)
        .slice(0, 16)
        .map((t) => mapAudiusTrack(t, tracksRes.host)),
      ...itunes.tracks,
    ],
    artists: (usersRes.data ?? []).slice(0, 10).map(mapAudiusArtist),
    albums: itunes.albums,
    playlists: (playlistsRes.data ?? [])
      .slice(0, 8)
      .map((p) => mapAudiusPlaylist(p, playlistsRes.host)),
  };

  cacheSet(cacheKey, results, 90);
  return results;
}

export async function fetchArtistDetail(id: string): Promise<ArtistDetail | null> {
  const cached = cacheGet<ArtistDetail>(`artist:${id}`);
  if (cached) return cached;

  const proxied = await workerFetch<ArtistDetail>(`/api/artist/${encodeURIComponent(id)}`);
  if (proxied) {
    cacheSet(`artist:${id}`, proxied, 240);
    return proxied;
  }

  const [provider, providerId] = id.includes(':') ? id.split(':', 2) : ['audius', id];
  if (provider === 'audius') {
    const [userRes, tracksRes] = await Promise.all([
      audiusGet<RawAudiusUser>(`/v1/users/${encodeURIComponent(providerId)}`),
      audiusGet<RawAudiusTrack[]>(
        `/v1/users/${encodeURIComponent(providerId)}/tracks?sort=plays&limit=20`
      ),
    ]);
    if (!userRes.data) return null;
    const detail: ArtistDetail = {
      artist: mapAudiusArtist(userRes.data),
      topTracks: (tracksRes.data ?? [])
        .filter((t) => t.id && t.is_streamable !== false)
        .map((t) => mapAudiusTrack(t, tracksRes.host)),
      albums: [],
    };
    cacheSet(`artist:${id}`, detail, 240);
    return detail;
  }

  return null;
}

export async function fetchAlbumDetail(id: string): Promise<AlbumDetail | null> {
  const cached = cacheGet<AlbumDetail>(`album:${id}`);
  if (cached) return cached;

  const proxied = await workerFetch<AlbumDetail>(`/api/album/${encodeURIComponent(id)}`);
  if (proxied) {
    cacheSet(`album:${id}`, proxied, 240);
    return proxied;
  }

  const [provider, providerId] = id.includes(':') ? id.split(':', 2) : ['itunes', id];
  if (provider === 'itunes') {
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(providerId)}&entity=song`
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
      const rows = json.results ?? [];
      const header = rows.find((r) => r.wrapperType === 'collection');
      if (!header) return null;
      const album: Album = {
        id: `itunes:${header.collectionId}`,
        provider: 'itunes',
        providerId: String(header.collectionId),
        title: String(header.collectionName || 'Album'),
        artist: String(header.artistName || 'Unknown Artist'),
        artistId: header.artistId ? `itunes:${header.artistId}` : undefined,
        artworkUrl: String(header.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        releaseDate: header.releaseDate ? String(header.releaseDate) : undefined,
        trackCount: header.trackCount ? Number(header.trackCount) : undefined,
        genre: header.primaryGenreName ? String(header.primaryGenreName) : undefined,
      };
      const tracks: Track[] = rows
        .filter((r) => r.wrapperType === 'track' && r.trackId && r.previewUrl)
        .map((item) => ({
          id: `itunes:${item.trackId}`,
          provider: 'itunes',
          providerId: String(item.trackId),
          title: String(item.trackName || 'Untitled'),
          artist: String(item.artistName || album.artist),
          artistId: item.artistId ? `itunes:${item.artistId}` : album.artistId,
          album: album.title,
          albumId: album.id,
          artworkUrl:
            String(item.artworkUrl100 || '').replace('100x100bb', '600x600bb') || album.artworkUrl,
          duration: Math.round((Number(item.trackTimeMillis) || 30_000) / 1000),
          streamUrl: String(item.previewUrl),
          isPreview: true,
          genre: item.primaryGenreName ? String(item.primaryGenreName) : album.genre,
        }));
      const detail = { album, tracks };
      cacheSet(`album:${id}`, detail, 240);
      return detail;
    } catch {
      return null;
    }
  }

  return null;
}

export async function fetchOnlinePlaylist(id: string): Promise<OnlinePlaylist | null> {
  const cached = cacheGet<OnlinePlaylist>(`playlist:${id}`);
  if (cached) return cached;

  const proxied = await workerFetch<OnlinePlaylist>(`/api/playlist/${encodeURIComponent(id)}`);
  if (proxied) {
    cacheSet(`playlist:${id}`, proxied, 240);
    return proxied;
  }

  const providerId = id.includes(':') ? id.split(':', 2)[1] : id;
  const [plRes, trRes] = await Promise.all([
    audiusGet<RawAudiusPlaylist[]>(`/v1/playlists/${encodeURIComponent(providerId)}`),
    audiusGet<RawAudiusTrack[]>(`/v1/playlists/${encodeURIComponent(providerId)}/tracks`),
  ]);
  const raw = Array.isArray(plRes.data) ? plRes.data[0] : (plRes.data as RawAudiusPlaylist | null);
  if (!raw) return null;
  const mapped = mapAudiusPlaylist(raw, plRes.host);
  if (trRes.data) {
    mapped.tracks = trRes.data
      .filter((t) => t.id && t.is_streamable !== false)
      .map((t) => mapAudiusTrack(t, trRes.host));
    mapped.trackCount = mapped.tracks.length;
  }
  cacheSet(`playlist:${id}`, mapped, 240);
  return mapped;
}

export async function fetchLyrics(artist: string, title: string): Promise<LyricsResult> {
  const key = `lyrics:${artist.toLowerCase()}:${title.toLowerCase()}`;
  const cached = cacheGet<LyricsResult>(key);
  if (cached) return cached;

  const proxied = await workerFetch<LyricsResult>(
    `/api/lyrics?artist=${encodeURIComponent(artist)}&title=${encodeURIComponent(title)}`
  );
  if (proxied) {
    cacheSet(key, proxied, 1800);
    return proxied;
  }

  try {
    const cleanTitle = title.replace(/\(feat\..*?\)|\[.*?\]/gi, '').trim();
    const res = await fetch(
      `https://lrclib.net/api/get?artist_name=${encodeURIComponent(
        artist.trim()
      )}&track_name=${encodeURIComponent(cleanTitle)}`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        plainLyrics?: string;
        syncedLyrics?: string;
      };
      if (data.plainLyrics || data.syncedLyrics) {
        const result: LyricsResult = {
          found: true,
          plainLyrics: data.plainLyrics,
          syncedLyrics: data.syncedLyrics,
          source: 'LRCLIB',
        };
        cacheSet(key, result, 1800);
        return result;
      }
    }
  } catch {
    // Graceful miss
  }

  return { found: false };
}

export function prefetchTrackStream(track: Track | undefined): void {
  if (!track?.streamUrl) return;
  try {
    // Hint the browser to warm DNS/TLS/initial connection for low-latency switching
    const existing = document.querySelector(`link[data-within-prefetch="${track.id}"]`);
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'audio';
    link.href = track.streamUrl;
    link.setAttribute('data-within-prefetch', track.id);
    document.head.appendChild(link);
    // Prune older hints so head stays clean
    const all = document.querySelectorAll('link[data-within-prefetch]');
    if (all.length > 8) {
      all[0].remove();
    }
  } catch {
    // Ignore prefetch errors on restricted webviews
  }
}
