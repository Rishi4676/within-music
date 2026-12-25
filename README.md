# WITHIN

> **Every sound. Right within reach.**

Online music streaming & discovery app built with React, Vite, TypeScript, Tailwind CSS, Framer Motion, Firebase (Spark free tier), Cloudflare Workers & Pages, and Capacitor 7 + AndroidX Media3 (`ExoPlayer` + `MediaSessionService`).

---

## Features

- **Design System:** Pure black dark theme (`#000000`, `#08080C`, `#101018`, `#161621`), electric violet (`#8B5CF6`) to blue (`#3B82F6`) gradients, `#A78BFA` highlights, selective glassmorphism, `Space Grotesk` + `Inter`, geometric glowing `W` logo, and animated `BrandLoader`.
- **Legal Free Online Music APIs (Pluggable Provider Layer):**
  - **Primary full-length streaming:** Audius Public API (trending, search, artist profiles, playlists, full streams) + optional Jamendo v3 API (royalty-free catalog).
  - **Rich metadata & discovery:** iTunes Search API & Deezer public search (album art, top tracks, albums, previews when full audio isn't licensed).
  - **Lyrics:** Free synced (LRC) + plain lyrics via LRCLIB.
- **Core Pages:**
  - **Home:** Personalized greeting, Quick Picks, Mood Mixes (Calm, Focus, Workout, Chill, Late Night), Recently Played, Trending Now, New Releases, Featured Playlists.
  - **Search:** Live debounced search across Songs, Artists, Albums, and Playlists + mood/genre browse cards + recent searches.
  - **Library:** 4 smart mini boxes (*Favorites*, *Recently Added*, *Most Played*, *Recently Played*), custom playlist create/edit/reorder/delete, and followed artists.
  - **Artist / Album / Playlist Detail Views:** Play All, Shuffle, Follow Artist, track reordering inside custom playlists.
  - **Full-Screen Now Playing:** Ambient artwork glow backdrop, smooth seek bar, shuffle, repeat (`off` / `all` / `one`), volume, sleep timer, Up Next queue drawer, and synced/plain lyrics panel.
  - **Settings:** Account & profile management, Email Verification, Sleep timer, Autoplay queue, Audio quality selector, Remember last tab, Daily **mood-aware** local notifications (Good Morning, Afternoon, Evening, Good Night + predicted peak listening hour + `Test Alert`), live `MaintenanceGate`, and `NetworkBanner`.
- **Zero-Latency Audio Engine:** Instant pause, `playRequestId` stale-request cancellation, queue prefetching (next 3 + prev 2 tracks), Media3 `DefaultLoadControl` buffer tuned to `750ms` playback / `1500ms` rebuffer, and automatic stop + notification cleanup on `onTaskRemoved()` / `handleOnDestroy()` / `pagehide` / `beforeunload`.
- **In-App APK Updater:** Native Kotlin `WithinUpdater` plugin using `FileProvider` + `REQUEST_INSTALL_PACKAGES` with full-screen `"Update and enjoy the music!"` prompt and live download progress bar tied to GitHub Release `latest`.

---

## Project Structure

```text
within/
├── src/                        # React + Vite + TypeScript frontend
│   ├── components/             # Brand, common UI, layout shell, auth modal, player
│   ├── contexts/               # AuthContext, LibraryContext, PlayerContext
│   ├── pages/                  # Home, Search, Library, Detail, Settings
│   ├── services/               # musicApi, userStore, nativeAudio, notifications, updater
│   └── lib/                    # firebase.ts, constants.ts
├── functions/worker/           # Cloudflare Worker API proxy (CORS, cache, rate limit)
├── android/                    # Capacitor 7 Android project + Media3 Kotlin plugins
│   └── app/src/main/java/com/within/music/
│       ├── MainActivity.java
│       ├── WithinPlaybackService.kt
│       ├── WithinAudioPlugin.kt
│       └── WithinUpdaterPlugin.kt
├── public/                     # PWA manifest, service worker, favicon, _redirects
├── firestore.rules             # Strict owner-only Firestore security rules
├── firestore.indexes.json      # Firestore indexes
└── .github/workflows/
    └── release-apk.yml         # Signed Release APK GitHub Actions pipeline
```

---

## Quick Start (Guest Preview Mode)

WITHIN works right out of the box even before configuring Firebase or Cloudflare Worker keys — it runs in **guest mode** with local storage and direct Audius/iTunes/LRCLIB access.

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` when you're ready to connect your own Firebase project and Cloudflare Worker:

```bash
cp .env.example .env
```

---

## 1. Create a Brand-New Firebase Project (Spark Free Tier)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project (e.g. `within-music`).
2. **Authentication → Sign-in method:**
   - Enable **Email/Password**.
   - Enable **Google** (select a support email).
3. **Project Settings → Your apps → Web (`</>`)**:
   - Register a web app and copy the config values into `.env`:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
4. **Cloud Firestore → Create database** (Production mode, Spark free tier).
5. Deploy strict owner-only rules & indexes:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```
6. *(Optional)* **Live MaintenanceGate:** Create document `/config/app` in Firestore with fields:
   - `enabled` (boolean): `false` (flip to `true` to show the maintenance screen live)
   - `title` (string): `"Tuning the frequencies"`
   - `message` (string): `"Back shortly."`
   - `estimatedEnd` (string): `"15 mins"`
7. **For Android Google Sign-In:**
   - Add an Android app in Firebase with package name **`com.within.music`**.
   - Add your Release & Debug SHA-1 / SHA-256 fingerprints.
   - Download `google-services.json` into `android/app/google-services.json` (git-ignored).

---

## 2. Deploy Cloudflare Worker API Proxy (`functions/worker/`)

```bash
cd functions/worker
npm install
npx wrangler login

# Optional: enable royalty-free Jamendo full-length catalog
npx wrangler secret put JAMENDO_CLIENT_ID

npx wrangler deploy
```

Copy the deployed Worker URL (e.g. `https://within-api.<subdomain>.workers.dev`) into your root `.env`:

```env
VITE_API_BASE_URL=https://within-api.<subdomain>.workers.dev
```

---

## 3. Deploy Web / PWA to Cloudflare Pages

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variables:** Add all `VITE_*` variables from `.env`.
- `public/_redirects` automatically handles SPA route fallbacks, and `public/sw.js` caches the app shell without intercepting audio streams.

---

## 4. Build a Signed Release APK via GitHub Actions

The workflow at [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml) compiles a signed Release APK and publishes it to your repository's permanent GitHub Release (`latest`).

1. Generate a permanent release keystore (once):
   ```bash
   keytool -genkey -v -keystore within-release.jks \
     -alias within -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Add these secrets in **GitHub Repo → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — base64 of `within-release.jks`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS` (`within`)
   - `ANDROID_KEY_PASSWORD`
   - `GOOGLE_SERVICES_JSON_BASE64` — base64 of `android/app/google-services.json`
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_API_BASE_URL`
3. Set `VITE_GITHUB_REPO=your-username/within` in your web `.env` so the in-app updater knows where to check `releases/latest`.
4. Push a version tag to trigger a signed Release APK:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

---

## Verification Commands

```bash
npm run typecheck           # Web TypeScript check
npm run worker:typecheck    # Cloudflare Worker TypeScript check
npm run build               # Vite production build -> dist/
npx cap sync android        # Sync web build & plugins to Android
```
