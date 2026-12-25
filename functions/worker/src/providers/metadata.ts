import type {
  AlbumDetail,
  ArtistDetail,
  OnlineAlbum,
  OnlineArtist,
  OnlineTrack,
  SearchResults,
} from '../types';

interface ItunesItem {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  collectionId?: number;
  artistId?: number;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
  trackCount?: number;
}

interface DeezerTrack {
  id: number;
  title: string;
  duration: number;
  preview?: string;
  artist?: { id: number; name: string; picture_big?: string; picture_medium?: string };
  album?: { id: number; title: string; cover_big?: string; cover_medium?: string };
}

interface DeezerArtist {
  id: number;
  name: string;
  nb_fan?: number;
  nb_album?: number;
  picture_xl?: string;
  picture_big?: string;
  picture_medium?: string;
}

interface DeezerAlbum {
  id: number;
  title: string;
  cover_big?: string;
  cover_medium?: string;
  release_date?: string;
  nb_tracks?: number;
  artist?: { id: number; name: string };
}

function upscaleItunesArt(url?: string): string {
  if (!url) return '';
  return url.replace('100x100bb', '600x600bb');
}

export async function searchItunes(
  query: string,
  limit = 12,
  country = 'IN'
): Promise<Partial<SearchResults>> {
  try {
    const encoded = encodeURIComponent(query);
    const [songRes, albumRes] = await Promise.all([
      fetch(
        `https://itunes.apple.com/search?term=${encoded}&country=${country}&entity=song&limit=${limit}`,
        { signal: AbortSignal.timeout(4500) }
      ),
      fetch(
        `https://itunes.apple.com/search?term=${encoded}&country=${country}&entity=album&limit=8`,
        { signal: AbortSignal.timeout(4500) }
      ),
    ]);

    const tracks: OnlineTrack[] = [];
    const albums: OnlineAlbum[] = [];

    if (songRes.ok) {
      const json = (await songRes.json()) as { results?: ItunesItem[] };
      for (const item of json.results ?? []) {
        if (!item.trackId || !item.trackName || !item.previewUrl) continue;
        tracks.push({
          id: `itunes:${item.trackId}`,
          provider: 'itunes',
          providerId: String(item.trackId),
          title: item.trackName,
          artist: item.artistName || 'Unknown Artist',
          artistId: item.artistId ? `itunes:${item.artistId}` : undefined,
          album: item.collectionName,
          albumId: item.collectionId ? `itunes:${item.collectionId}` : undefined,
          artworkUrl: upscaleItunesArt(item.artworkUrl100),
          duration: Math.round((item.trackTimeMillis ?? 30_000) / 1000),
          streamUrl: item.previewUrl,
          isPreview: true,
          genre: item.primaryGenreName,
          releaseDate: item.releaseDate,
        });
      }
    }

    if (albumRes.ok) {
      const json = (await albumRes.json()) as { results?: ItunesItem[] };
      for (const item of json.results ?? []) {
        if (!item.collectionId || !item.collectionName) continue;
        albums.push({
          id: `itunes:${item.collectionId}`,
          provider: 'itunes',
          providerId: String(item.collectionId),
          title: item.collectionName,
          artist: item.artistName || 'Unknown Artist',
          artistId: item.artistId ? `itunes:${item.artistId}` : undefined,
          artworkUrl: upscaleItunesArt(item.artworkUrl100),
          releaseDate: item.releaseDate,
          trackCount: item.trackCount,
          genre: item.primaryGenreName,
        });
      }
    }

    return { tracks, albums };
  } catch {
    return {};
  }
}

export async function searchDeezer(query: string, limit = 10): Promise<Partial<SearchResults>> {
  try {
    const encoded = encodeURIComponent(query);
    const [artistRes, albumRes] = await Promise.all([
      fetch(`https://api.deezer.com/search/artist?q=${encoded}&limit=6`, {
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://api.deezer.com/search/album?q=${encoded}&limit=${limit}`, {
        signal: AbortSignal.timeout(4500),
      }),
    ]);

    const artists: OnlineArtist[] = [];
    const albums: OnlineAlbum[] = [];

    if (artistRes.ok) {
      const json = (await artistRes.json()) as { data?: DeezerArtist[] };
      for (const a of json.data ?? []) {
        artists.push({
          id: `deezer:${a.id}`,
          provider: 'deezer',
          providerId: String(a.id),
          name: a.name,
          imageUrl: a.picture_big || a.picture_medium || '',
          bannerUrl: a.picture_xl || a.picture_big,
          followers: a.nb_fan,
          trackCount: a.nb_album,
        });
      }
    }

    if (albumRes.ok) {
      const json = (await albumRes.json()) as { data?: DeezerAlbum[] };
      for (const al of json.data ?? []) {
        albums.push({
          id: `deezer:${al.id}`,
          provider: 'deezer',
          providerId: String(al.id),
          title: al.title,
          artist: al.artist?.name || 'Unknown Artist',
          artistId: al.artist?.id ? `deezer:${al.artist.id}` : undefined,
          artworkUrl: al.cover_big || al.cover_medium || '',
          releaseDate: al.release_date,
          trackCount: al.nb_tracks,
        });
      }
    }

    return { artists, albums };
  } catch {
    return {};
  }
}

interface ItunesRssEntry {
  id?: { attributes?: { 'im:id'?: string } };
  'im:name'?: { label?: string };
  'im:artist'?: { label?: string };
  'im:collection'?: { 'im:name'?: { label?: string } };
  'im:image'?: Array<{ label?: string }>;
  'im:releaseDate'?: { label?: string };
  category?: { attributes?: { label?: string } };
  link?: Array<{ attributes?: { rel?: string; type?: string; href?: string; 'im:assetType'?: string } }>;
}

/**
 * Live auto-updating Apple Music / iTunes India Tamil Top Songs RSS feed.
 * Zero API key required, legal previews & high-res artwork, updated daily.
 */
export async function fetchItunesTamilChart(limit = 50): Promise<OnlineTrack[]> {
  const urls = [
    'https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1266/json', // Regional Indian
    'https://itunes.apple.com/in/rss/topsongs/limit=100/genre=1262/json', // Indian
  ];

  const responses = await Promise.all(
    urls.map(async (u) => {
      try {
        const res = await fetch(u, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return [] as ItunesRssEntry[];
        const json = (await res.json()) as { feed?: { entry?: ItunesRssEntry[] } };
        return json.feed?.entry ?? [];
      } catch {
        return [] as ItunesRssEntry[];
      }
    })
  );

  const seen = new Set<string>();
  const tracks: OnlineTrack[] = [];

  for (const entries of responses) {
    for (const entry of entries) {
      const cat = entry.category?.attributes?.label || '';
      if (!/tamil/i.test(cat)) continue;
      const trackId = entry.id?.attributes?.['im:id'];
      const previewLink = entry.link?.find(
        (l) => l.attributes?.rel === 'enclosure' && l.attributes?.href
      )?.attributes?.href;
      if (!trackId || !previewLink || seen.has(trackId)) continue;
      seen.add(trackId);

      const imgs = entry['im:image'] ?? [];
      const rawImg = imgs[imgs.length - 1]?.label || '';
      const artworkUrl = rawImg.replace(/\d+x\d+bb(\.\w+)$/, '600x600bb$1');

      tracks.push({
        id: `itunes:${trackId}`,
        provider: 'itunes',
        providerId: trackId,
        title: entry['im:name']?.label || 'Untitled',
        artist: entry['im:artist']?.label || 'Tamil Artist',
        album: entry['im:collection']?.['im:name']?.label,
        artworkUrl,
        duration: 30,
        streamUrl: previewLink,
        isPreview: true,
        genre: 'Tamil',
        releaseDate: entry['im:releaseDate']?.label,
      });

      if (tracks.length >= limit) return tracks;
    }
  }

  return tracks;
}

export async function getItunesAlbum(collectionId: string): Promise<AlbumDetail | null> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(collectionId)}&entity=song`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: ItunesItem[] };
    const rows = json.results ?? [];
    const header = rows.find((r) => r.wrapperType === 'collection');
    if (!header || !header.collectionId) return null;

    const album: OnlineAlbum = {
      id: `itunes:${header.collectionId}`,
      provider: 'itunes',
      providerId: String(header.collectionId),
      title: header.collectionName || 'Album',
      artist: header.artistName || 'Unknown Artist',
      artistId: header.artistId ? `itunes:${header.artistId}` : undefined,
      artworkUrl: upscaleItunesArt(header.artworkUrl100),
      releaseDate: header.releaseDate,
      trackCount: header.trackCount,
      genre: header.primaryGenreName,
    };

    const tracks: OnlineTrack[] = rows
      .filter((r) => r.wrapperType === 'track' && r.trackId && r.previewUrl)
      .map((item) => ({
        id: `itunes:${item.trackId}`,
        provider: 'itunes',
        providerId: String(item.trackId),
        title: item.trackName || 'Untitled',
        artist: item.artistName || album.artist,
        artistId: item.artistId ? `itunes:${item.artistId}` : album.artistId,
        album: album.title,
        albumId: album.id,
        artworkUrl: upscaleItunesArt(item.artworkUrl100) || album.artworkUrl,
        duration: Math.round((item.trackTimeMillis ?? 30_000) / 1000),
        streamUrl: item.previewUrl!,
        isPreview: true,
        genre: item.primaryGenreName || album.genre,
        releaseDate: item.releaseDate,
      }));

    return { album, tracks };
  } catch {
    return null;
  }
}

export async function getDeezerArtist(artistId: string): Promise<ArtistDetail | null> {
  try {
    const [artistRes, topRes, albumRes] = await Promise.all([
      fetch(`https://api.deezer.com/artist/${encodeURIComponent(artistId)}`, {
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://api.deezer.com/artist/${encodeURIComponent(artistId)}/top?limit=15`, {
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`https://api.deezer.com/artist/${encodeURIComponent(artistId)}/albums?limit=12`, {
        signal: AbortSignal.timeout(4500),
      }),
    ]);

    if (!artistRes.ok) return null;
    const a = (await artistRes.json()) as DeezerArtist & { error?: unknown };
    if (a.error || !a.id) return null;

    const artist: OnlineArtist = {
      id: `deezer:${a.id}`,
      provider: 'deezer',
      providerId: String(a.id),
      name: a.name,
      imageUrl: a.picture_big || a.picture_medium || '',
      bannerUrl: a.picture_xl || a.picture_big,
      followers: a.nb_fan,
      trackCount: a.nb_album,
    };

    const topTracks: OnlineTrack[] = [];
    if (topRes.ok) {
      const json = (await topRes.json()) as { data?: DeezerTrack[] };
      for (const t of json.data ?? []) {
        if (!t.preview) continue;
        topTracks.push({
          id: `deezer:${t.id}`,
          provider: 'deezer',
          providerId: String(t.id),
          title: t.title,
          artist: t.artist?.name || artist.name,
          artistId: artist.id,
          album: t.album?.title,
          albumId: t.album?.id ? `deezer:${t.album.id}` : undefined,
          artworkUrl: t.album?.cover_big || t.album?.cover_medium || artist.imageUrl,
          duration: t.duration,
          streamUrl: t.preview,
          isPreview: true,
        });
      }
    }

    const albums: OnlineAlbum[] = [];
    if (albumRes.ok) {
      const json = (await albumRes.json()) as { data?: DeezerAlbum[] };
      for (const al of json.data ?? []) {
        albums.push({
          id: `deezer:${al.id}`,
          provider: 'deezer',
          providerId: String(al.id),
          title: al.title,
          artist: artist.name,
          artistId: artist.id,
          artworkUrl: al.cover_big || al.cover_medium || '',
          releaseDate: al.release_date,
          trackCount: al.nb_tracks,
        });
      }
    }

    return { artist, topTracks, albums };
  } catch {
    return null;
  }
}

export async function getDeezerAlbum(albumId: string): Promise<AlbumDetail | null> {
  try {
    const res = await fetch(`https://api.deezer.com/album/${encodeURIComponent(albumId)}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as DeezerAlbum & {
      tracks?: { data?: DeezerTrack[] };
      error?: unknown;
    };
    if (data.error || !data.id) return null;

    const album: OnlineAlbum = {
      id: `deezer:${data.id}`,
      provider: 'deezer',
      providerId: String(data.id),
      title: data.title,
      artist: data.artist?.name || 'Unknown Artist',
      artistId: data.artist?.id ? `deezer:${data.artist.id}` : undefined,
      artworkUrl: data.cover_big || data.cover_medium || '',
      releaseDate: data.release_date,
      trackCount: data.nb_tracks,
    };

    const tracks: OnlineTrack[] = (data.tracks?.data ?? [])
      .filter((t) => Boolean(t.preview))
      .map((t) => ({
        id: `deezer:${t.id}`,
        provider: 'deezer',
        providerId: String(t.id),
        title: t.title,
        artist: t.artist?.name || album.artist,
        artistId: t.artist?.id ? `deezer:${t.artist.id}` : album.artistId,
        album: album.title,
        albumId: album.id,
        artworkUrl: album.artworkUrl,
        duration: t.duration,
        streamUrl: t.preview!,
        isPreview: true,
      }));

    return { album, tracks };
  } catch {
    return null;
  }
}
