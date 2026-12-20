# Changelog

All notable changes to **GienPhim Frontend (`GienPhim_UI_Netflix`)** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- **Multi-Provider Movie Engine (`src/services/movieService.js`)**:
  - Added `kkphimProvider.js` (`https://phimapi.com`) alongside `ophimProvider.js` (`https://ophim1.com`).
  - Implemented `auto` mode prioritizing KKPhim with automatic OPhim fallback and a 5-minute failure cooldown (`PROVIDER_COOLDOWN_MS`).
  - Added `getEffectiveServer()` and `getMovieDetailBySource(slug, source)` for source-accurate persistence and playback.
  - Added Server/Provider selector in `SettingsModal.jsx` (`Auto`, `KKPhim`, `OPhim`) with 5-language labels.
- **Cross-Server History & Favorites (`src/pages/MyListHistoryPage.jsx`)**:
  - Added **Current Server / Other Server** view switcher to preserve visibility of saved items across providers.
  - Added offline metadata snapshot fallback cards styled in the project's dark palette (`#1f1f1f` / `#141414`).
- **Smart Filters & Franchise Matching (`kkphimProvider.js`, `BrowsePage.jsx`)**:
  - Added dynamic year generation, `phim-long-tieng` / `phim-long-tien` language mapping, `sort_lang` filter dropdown, and filter bar support on search pages.
  - Added franchise/related-season discovery (`getFranchiseMovies`) matching clean titles, TV `tmdb.id` + `type`, and season/year ordering.
- **Mobile UI & Touch Hooks**:
  - Added `src/hooks/useIsMobile.js` using `matchMedia` for reactive mobile breakpoint detection.
  - Added horizontal touch swipe and auto-centering thumbnail strip to `HeroBanner.jsx`.
- **Documentation Hub**:
  - Added `docs/kkphim-api.md`, `docs/SYSTEM_DESIGN.md`, `docs/API_INTEGRATION.md`, `docs/DEPLOYMENT_GUIDE.md`, and `CHANGELOG.md`.

### Changed
- Separated `source` (`'kkphim' | 'ophim'`) from integer episode `server` index (`0, 1, 2...`) in `src/services/movieApi.js`, `MovieDetailPage.jsx`, and `WatchPage.jsx`.
- Updated `src/utils/mediaUtils.js` and `src/config/env.config.js` to normalize CDN image URLs per provider (`https://phimimg.com` for KKPhim, `https://img.ophim.live/uploads/movies` for OPhim).
- Synced all new UI strings across all 5 locale files (`vi.js`, `en.js`, `ja.js`, `ko.js`, `zh.js`).
- Replaced outdated `README.md` with a structured Documentation Hub layout.

### Fixed
- Fixed mobile tap/click blocking on `FranchiseSection.jsx`, `SpotlightSection.jsx`, and `ImageWithFallback.jsx` by removing `*:hover { pointer-events: none; }` from `src/index.css` and adding accessible `role="button"` / `tabIndex={0}` / keyboard handlers.
- Fixed mobile action button width compression on `MovieDetailPage.css` and centered `.md-gallery__row` when fewer images are present.
- Fixed `BrowsePage.jsx` `hasFilter` check (`sortType !== 'desc'`), redundant dropdown hiding, and accented category/country title resolution.
- Fixed `HeroBanner.css` mobile height (`50vh`), bottom content anchor, and circular scrollable thumbnail strip.

### Removed
- Removed legacy single-provider `src/services/ophimApi.js` in favor of `src/services/movieService.js`.
- Removed obsolete `docs/API_DOCUMENTATION.md` and `docs/FRONTEND_API_SERVICES.md` (consolidated into `docs/API_INTEGRATION.md`).

---

## [2.3.3] - 2026-06-15

### Added
- Integrated **Artplayer 5.4.0** with **HLS.js 1.6.16**, mobile orientation lock, and persistent floating PiP (`PersistentPlayer`, `MiniPlayer`, `PiPContext`).
- Added scheduled announcement banner & modal system (`AnnouncementBar`, `announcementApi.js`).
- Added Japanese (`ja`), Korean (`ko`), and Chinese (`zh`) translations alongside Vietnamese (`vi`) and English (`en`).
- Added Dark-Night theme preset and optimized theme switching (`ThemeContext`, `useAutoTheme`).
- Added multi-profile management (`ProfilesPage`), support ticket workflows (`MyTicketsPage`, `ModeratorPage`), and centralized environment config (`env.config.js`).
