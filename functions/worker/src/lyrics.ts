import type { LyricsResult } from './types';

interface LrcLibEntry {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  instrumental?: boolean;
}

export async function lookupLyrics(artist: string, title: string): Promise<LyricsResult> {
  const cleanArtist = artist.trim();
  const cleanTitle = title.replace(/\(feat\..*?\)|\[.*?\]/gi, '').trim();
  if (!cleanArtist || !cleanTitle) return { found: false };

  try {
    const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(
      cleanArtist
    )}&track_name=${encodeURIComponent(cleanTitle)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'WITHIN-Music/1.0 (https://within.app)' },
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const data = (await res.json()) as LrcLibEntry;
      if (data.syncedLyrics || data.plainLyrics) {
        return {
          found: true,
          syncedLyrics: data.syncedLyrics ?? undefined,
          plainLyrics: data.plainLyrics ?? undefined,
          source: 'LRCLIB',
        };
      }
    }

    // Fallback search endpoint
    const searchUrl = `https://lrclib.net/api/search?track_name=${encodeURIComponent(
      cleanTitle
    )}&artist_name=${encodeURIComponent(cleanArtist)}`;
    const sRes = await fetch(searchUrl, {
      headers: { 'User-Agent': 'WITHIN-Music/1.0 (https://within.app)' },
      signal: AbortSignal.timeout(4500),
    });
    if (sRes.ok) {
      const list = (await sRes.json()) as LrcLibEntry[];
      const hit = list.find((item) => item.syncedLyrics || item.plainLyrics);
      if (hit) {
        return {
          found: true,
          syncedLyrics: hit.syncedLyrics ?? undefined,
          plainLyrics: hit.plainLyrics ?? undefined,
          source: 'LRCLIB',
        };
      }
    }
  } catch {
    // Graceful no-lyrics response
  }

  return { found: false };
}
