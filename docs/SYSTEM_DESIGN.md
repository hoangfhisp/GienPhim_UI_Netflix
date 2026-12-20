# System Design — GienPhim Frontend

Architecture, multi-provider aggregation, playback pipeline, state management, and mobile UX design for `GienPhim_UI_Netflix`.

---

## 1. Directory & Module Architecture

```text
src/
├── assets/               # Static images, logos, and media assets
├── components/           # Reusable UI components & feature widgets
│   ├── AnnouncementBar/  # Scheduled marquee/box announcements
│   ├── auth/             # Login, Register, OTP, Password reset forms
│   ├── FranchiseSection/ # Related seasons & sequel movie cards
│   ├── HeroBanner/       # Featured carousel with mobile touch swipe
│   ├── MovieCard/        # Poster card with lazy fallback & badges
│   ├── MovieRow/         # Horizontal scrollable category rows
│   ├── PersistentPlayer/ # Global Artplayer instance + floating PiP
│   ├── SettingsModal/    # Theme, language, and server/provider settings
│   └── SpotlightSection/ # Spotlight showcase cards
├── config/
│   └── env.config.js     # Centralized Vite environment configuration
├── constants/            # Static app constants & filter presets
├── contexts/
│   ├── AuthContext.jsx   # User session, active profile, JWT state
│   ├── PiPContext.jsx    # Floating Picture-in-Picture playback state
│   └── ThemeContext.jsx  # Theme presets & auto-theme preference
├── hooks/
│   ├── useAutoTheme.js   # Time/OS-based theme switching
│   ├── useIsMobile.js    # Reactive matchMedia mobile breakpoint hook
│   ├── usePictureInPicture.js
│   └── useWakeLock.js    # Screen Wake Lock during video playback
├── locales/              # 5-language dictionaries (vi, en, ja, ko, zh)
├── pages/                # Route-level page components
├── routes/
│   └── AppRoutes.jsx     # Dual-language (vi/en) React Router v7 routes
├── services/
│   ├── api.js            # Axios instance + 401 refresh token queue
│   ├── movieApi.js       # Backend favorites & watch history client
│   ├── movieService.js   # Multi-provider orchestrator & circuit breaker
│   └── providers/        # kkphimProvider.js & ophimProvider.js
└── utils/
    ├── lang.js           # i18n helper, PATHS registry, getPath()
    └── mediaUtils.js     # Shared CDN image URL & pagination normalizers
```

---

## 2. Multi-Provider Movie Engine

GienPhim decouples UI pages from any single upstream movie API via `src/services/movieService.js`.

### Provider Selection & Circuit Breaker

* **Modes** (`localStorage.getItem('gp_server')`, default `'auto'`):
  * `auto`: Prioritizes **KKPhim** (`kkphimProvider`), falling back to **OPhim** (`ophimProvider`) on network error, HTTP failure, or empty payload.
  * `kkphim`: Locks queries to KKPhim.
  * `ophim`: Locks queries to OPhim.
* **5-Minute Cooldown (`PROVIDER_COOLDOWN_MS`)**: In `auto` mode, if a provider throws an error, `providerFailureUntil[key]` is set to `Date.now() + 5 * 60 * 1000`, skipping the failing provider on subsequent calls until cooldown expires.
* **Source Resolution**: `lastResolvedProvider` tracks which provider actually served data in `auto` mode, exposed via `getEffectiveServer()` so `movieApi` persists the exact `source` (`'kkphim'` or `'ophim'`) to MySQL.

```mermaid
sequenceDiagram
    participant Page as React Page
    participant MS as movieService (auto)
    participant KK as kkphimProvider
    participant OP as ophimProvider
    participant BE as GienPhim Backend

    Page->>MS: getMovieDetail(slug)
    alt KKPhim healthy
        MS->>KK: getMovieDetail(slug)
        KK-->>MS: Normalized Movie + Episodes
        MS-->>Page: { movie, episodes, provider: "kkphim" }
    else KKPhim fails / cooldown
        MS->>OP: getMovieDetail(slug)
        OP-->>MS: Normalized Movie + Episodes
        MS-->>Page: { movie, episodes, provider: "ophim" }
    end
    Page->>BE: POST /api/movies/history { slug, source: movie.provider, ... }
```

### Franchise & Related Series Matching

In `kkphimProvider.js`, `getFranchiseMovies(movie)`:
1. Extracts a clean base title from `movie.name` and `movie.origin_name` (stripping season/part suffixes).
2. Queries KKPhim search and filters candidates by matching `tmdb.id` + `type` (for TV series) or normalized title similarity.
3. Sorts related entries chronologically by year / season order so sequels and prequels appear cleanly in `FranchiseSection`.

---

## 3. Video Playback & Persistent PiP

* **Player Core**: Powered by **Artplayer 5.4.0** integrated with **HLS.js 1.6.16** for `.m3u8` adaptive streams.
* **Persistent PiP (`PiPContext` + `PersistentPlayer` + `MiniPlayer`)**:
  * Allows users to minimize an active stream and continue browsing catalog pages without interrupting playback.
  * Tracks current episode, server index, and playback timestamp (`timePos`), syncing progress to `POST /api/movies/history`.
* **Mobile Playback Enhancements**: Orientation lock support and `useWakeLock` prevent screen dimming during fullscreen playback.

---

## 4. Cross-Server History & Favorites UX

Because KKPhim and OPhim can use different slugs for the same film—or one upstream provider may go offline—`MyListHistoryPage.jsx` implements:

1. **Source Switcher**: Toggle between **Current Server** (`effectiveSource`) and **Other Server** (`otherSource`).
2. **Scoped Caching**: Metadata lookups are cached by composite key `${source}:${slug}` via `movieService.getMovieDetailBySource(slug, source)`.
3. **Graceful Offline Snapshots**:
   * Items belonging to the **current server** always navigate to Watch / Movie Detail.
   * Items from the **other server** display stored backend snapshots (`name`, `originName`, `thumbUrl`) on a `#1f1f1f` / `#141414` card and route to Search so users can locate the title on the active provider.

---

## 5. Routing, i18n & Theme System

* **Dual-Language Routing (`src/routes/AppRoutes.jsx`, `src/utils/lang.js`)**:
  * Registers both Vietnamese and English path aliases (e.g., `/phim/:slug` & `/movie/:slug`, `/xem-phim/:slug` & `/watch/:slug`, `/danh-sach/:slug` & `/list/:slug`).
* **5-Locale Dictionary (`src/locales/`)**:
  * `vi.js` (Vietnamese), `en.js` (English), `ja.js` (Japanese), `ko.js` (Korean), and `zh.js` (Chinese).
* **Mobile Touch & Swipe Design**:
  * `useIsMobile` hook (`matchMedia`) dynamically adjusts API page sizes (e.g., Spotlight items on `HomePage`) and layout density.
  * `HeroBanner.jsx` registers imperative native touch listeners (`touchstart` / `touchmove` / `touchend` with `|dx| > 50 && |dx| > |dy|`) on `heroRef` and auto-centers the active circular thumbnail on mobile.
  * Interactive cards (`FranchiseSection`, `SpotlightSection`, `ImageWithFallback`) expose `role="button"`, `tabIndex={0}`, and `onKeyDown` without blocking touch pointer events.
