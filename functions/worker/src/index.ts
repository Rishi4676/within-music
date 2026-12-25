import { checkRateLimit, getCached, setCached } from './cache';
import { lookupLyrics } from './lyrics';
import { AudiusProvider } from './providers/audius';
import { JamendoProvider } from './providers/jamendo';
import {
  fetchItunesTamilChart,
  getDeezerAlbum,
  getDeezerArtist,
  getItunesAlbum,
  searchDeezer,
  searchItunes,
} from './providers/metadata';
import type { Env, HomeFeed, SearchResults } from './types';

function corsHeaders(origin: string | null, env: Env): HeadersInit {
  const allowed = (env.ALLOWED_ORIGINS || '*').split(',').map((s) => s.trim());
  const allowOrigin =
    allowed.includes('*') || !origin
      ? '*'
      : allowed.includes(origin)
        ? origin
        : allowed[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  origin: string | null,
  env: Env,
  cacheSeconds = 0
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    ...(corsHeaders(origin, env) as Record<string, string>),
  };
  if (cacheSeconds > 0) {
    headers['Cache-Control'] = `public, max-age=${cacheSeconds}`;
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function parseCompositeId(raw: string): { provider: string; providerId: string } {
  const decoded = decodeURIComponent(raw);
  const idx = decoded.indexOf(':');
  if (idx === -1) return { provider: 'audius', providerId: decoded };
  return {
    provider: decoded.slice(0, idx),
    providerId: decoded.slice(idx + 1),
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin');
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
    }
    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Method not allowed' }, 405, origin, env);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/' || path === '/api/health') {
      return jsonResponse(
        {
          ok: true,
          service: 'WITHIN API Proxy',
          providers: {
            audius: true,
            jamendo: Boolean(env.JAMENDO_CLIENT_ID),
            itunes: true,
            deezer: true,
            lrclib: true,
          },
        },
        200,
        origin,
        env
      );
    }

    // Per-IP sliding window rate limiter
    const ip = request.headers.get('CF-Connecting-IP') || 'anonymous';
    const limitPerMin = Number(env.RATE_LIMIT_PER_MIN || '90') || 90;
    const rate = checkRateLimit(ip, limitPerMin);
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Rate limit exceeded. Please try again shortly.' },
        429,
        origin,
        env
      );
    }

    const audius = new AudiusProvider(env.AUDIUS_APP_NAME || 'WITHIN_MUSIC_APP');
    const jamendo = new JamendoProvider(env.JAMENDO_CLIENT_ID);

    try {
      // GET /api/home — Combined discovery feed with short isolate cache
      if (path === '/api/home') {
        const cacheKey = 'home:v1';
        const hit = getCached<HomeFeed>(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 120);

        const [
          trending,
          playlists,
          electronic,
          chill,
          hiphop,
          ambient,
          jamendoTracks,
          tamilChart,
          tamilAudius,
          tamilLofi,
          tamilOldAudius,
          tamilOldItunes,
          tamilClassic90s,
        ] = await Promise.all([
          audius.getTrending(24),
          audius.getFeaturedPlaylists(8),
          audius.getTrending(10, 'Electronic'),
          audius.getTrending(10, 'Ambient'),
          audius.getTrending(10, 'Hip-Hop/Rap'),
          audius.getTrending(10, 'Lo-Fi'),
          jamendo.getTrending(8),
          fetchItunesTamilChart(40),
          audius.search('tamil', 16),
          audius.search('tamil lofi', 10),
          audius.search('ilaiyaraaja', 12),
          searchItunes('ilaiyaraaja spb old tamil hits', 14, 'IN'),
          searchItunes('90s tamil classics a r rahman', 12, 'IN'),
        ]);

        const dedupe = (list: typeof trending) => {
          const seen = new Set<string>();
          return list.filter((t) => {
            if (seen.has(t.id)) return false;
            seen.add(t.id);
            return true;
          });
        };

        const tamilTrending = dedupe([
          ...(tamilAudius.tracks ?? []),
          ...tamilChart,
          ...(tamilLofi.tracks ?? []),
        ]);
        const tamilOldGold = dedupe([
          ...(tamilOldAudius.tracks ?? []),
          ...(tamilOldItunes.tracks ?? []),
          ...(tamilClassic90s.tracks ?? []),
        ]);
        const tamil = dedupe([...tamilChart, ...(tamilAudius.tracks ?? []), ...tamilOldGold]);

        const feed: HomeFeed = {
          trending,
          quickPicks: [...tamilTrending.slice(0, 4), ...trending.slice(0, 4)].slice(0, 8),
          newReleases: [...tamilChart.slice(0, 8), ...jamendoTracks, ...trending.slice(8, 16)].slice(0, 14),
          tamil,
          tamilTrending,
          tamilOldGold,
          updatedAt: Date.now(),
          featuredPlaylists: playlists,
          moods: {
            calm: chill.slice(0, 8),
            focus: ambient.slice(0, 8),
            workout: [...electronic.slice(0, 4), ...hiphop.slice(0, 4)],
            chill: [...ambient.slice(0, 4), ...chill.slice(0, 4)],
            'late-night': [...electronic.slice(4, 8), ...ambient.slice(0, 4)],
          },
        };

        setCached(cacheKey, feed, 180);
        return jsonResponse(feed, 200, origin, env, 120);
      }

      // GET /api/tamil/charts — Live auto-updating Tamil top chart
      if (path === '/api/tamil/charts') {
        const cacheKey = 'tamil:charts:v1';
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 120);

        const [chart, audiusTamil] = await Promise.all([
          fetchItunesTamilChart(50),
          audius.search('tamil', 16),
        ]);
        const seen = new Set<string>();
        const tracks = [...chart, ...(audiusTamil.tracks ?? [])].filter((t) => {
          if (seen.has(t.id)) return false;
          seen.add(t.id);
          return true;
        });
        const payload = { tracks, updatedAt: Date.now() };
        setCached(cacheKey, payload, 180);
        return jsonResponse(payload, 200, origin, env, 120);
      }

      // GET /api/tamil?q=&limit=
      if (path === '/api/tamil') {
        const q = (url.searchParams.get('q') || 'tamil hits').trim();
        const limit = Math.min(30, Math.max(1, Number(url.searchParams.get('limit') || '24')));
        const cacheKey = `tamil:${q.toLowerCase()}:${limit}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 120);

        const audiusQuery = q.toLowerCase().includes('tamil') ? q : `${q} tamil`;
        const [audiusRes, itunesRes] = await Promise.all([
          audius.search(audiusQuery, limit),
          searchItunes(audiusQuery, limit, 'IN'),
        ]);

        const seen = new Set<string>();
        const tracks = [...(audiusRes.tracks ?? []), ...(itunesRes.tracks ?? [])].filter((t) => {
          if (seen.has(t.id)) return false;
          seen.add(t.id);
          return true;
        });

        const payload = { query: audiusQuery, tracks: tracks.slice(0, limit) };
        setCached(cacheKey, payload, 180);
        return jsonResponse(payload, 200, origin, env, 120);
      }

      // GET /api/trending?genre=&limit=
      if (path === '/api/trending') {
        const genre = url.searchParams.get('genre') || undefined;
        const limit = Math.min(40, Math.max(1, Number(url.searchParams.get('limit') || '24')));
        const cacheKey = `trending:${genre || 'all'}:${limit}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 120);

        const tracks = await audius.getTrending(limit, genre);
        const payload = { tracks };
        setCached(cacheKey, payload, 180);
        return jsonResponse(payload, 200, origin, env, 120);
      }

      // GET /api/search?q=&limit=
      if (path === '/api/search') {
        const query = (url.searchParams.get('q') || '').trim();
        if (!query) {
          return jsonResponse(
            { query: '', tracks: [], artists: [], albums: [], playlists: [] },
            200,
            origin,
            env
          );
        }
        const limit = Math.min(25, Math.max(1, Number(url.searchParams.get('limit') || '16')));
        const cacheKey = `search:${query.toLowerCase()}:${limit}`;
        const hit = getCached<SearchResults>(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 90);

        const [audiusRes, jamendoRes, itunesRes, deezerRes] = await Promise.all([
          audius.search(query, limit),
          jamendo.search(query, 8),
          searchItunes(query, 8),
          searchDeezer(query, 8),
        ]);

        // Prioritize full-length tracks (Audius + Jamendo) first, then metadata previews
        const results: SearchResults = {
          query,
          tracks: [
            ...(audiusRes.tracks ?? []),
            ...(jamendoRes.tracks ?? []),
            ...(itunesRes.tracks ?? []),
          ],
          artists: [...(audiusRes.artists ?? []), ...(deezerRes.artists ?? [])].slice(0, 12),
          albums: [...(deezerRes.albums ?? []), ...(itunesRes.albums ?? [])].slice(0, 12),
          playlists: audiusRes.playlists ?? [],
        };

        setCached(cacheKey, results, 120);
        return jsonResponse(results, 200, origin, env, 90);
      }

      // GET /api/artist/:id
      if (path.startsWith('/api/artist/')) {
        const raw = path.slice('/api/artist/'.length);
        const { provider, providerId } = parseCompositeId(raw);
        const cacheKey = `artist:${provider}:${providerId}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 300);

        const detail =
          provider === 'deezer'
            ? await getDeezerArtist(providerId)
            : await audius.getArtist(providerId);
        if (!detail) return jsonResponse({ error: 'Artist not found' }, 404, origin, env);
        setCached(cacheKey, detail, 300);
        return jsonResponse(detail, 200, origin, env, 300);
      }

      // GET /api/album/:id
      if (path.startsWith('/api/album/')) {
        const raw = path.slice('/api/album/'.length);
        const { provider, providerId } = parseCompositeId(raw);
        const cacheKey = `album:${provider}:${providerId}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 300);

        const detail =
          provider === 'itunes'
            ? await getItunesAlbum(providerId)
            : await getDeezerAlbum(providerId);
        if (!detail) return jsonResponse({ error: 'Album not found' }, 404, origin, env);
        setCached(cacheKey, detail, 300);
        return jsonResponse(detail, 200, origin, env, 300);
      }

      // GET /api/playlist/:id
      if (path.startsWith('/api/playlist/')) {
        const raw = path.slice('/api/playlist/'.length);
        const { providerId } = parseCompositeId(raw);
        const cacheKey = `playlist:${providerId}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 240);

        const playlist = await audius.getPlaylist(providerId);
        if (!playlist) return jsonResponse({ error: 'Playlist not found' }, 404, origin, env);
        setCached(cacheKey, playlist, 240);
        return jsonResponse(playlist, 200, origin, env, 240);
      }

      // GET /api/stream/:id
      if (path.startsWith('/api/stream/')) {
        const raw = path.slice('/api/stream/'.length);
        const { provider, providerId } = parseCompositeId(raw);
        const streamUrl =
          provider === 'jamendo'
            ? await jamendo.getStreamUrl(providerId)
            : await audius.getStreamUrl(providerId);
        if (!streamUrl) return jsonResponse({ error: 'Stream unavailable' }, 404, origin, env);
        return jsonResponse({ streamUrl }, 200, origin, env, 60);
      }

      // GET /api/lyrics?artist=&title=
      if (path === '/api/lyrics') {
        const artist = url.searchParams.get('artist') || '';
        const title = url.searchParams.get('title') || '';
        const cacheKey = `lyrics:${artist.toLowerCase()}:${title.toLowerCase()}`;
        const hit = getCached(cacheKey);
        if (hit) return jsonResponse(hit, 200, origin, env, 600);

        const result = await lookupLyrics(artist, title);
        setCached(cacheKey, result, 3600);
        return jsonResponse(result, 200, origin, env, 600);
      }

      return jsonResponse({ error: 'Endpoint not found' }, 404, origin, env);
    } catch {
      return jsonResponse({ error: 'Upstream service temporarily unavailable' }, 502, origin, env);
    }
  },
};
