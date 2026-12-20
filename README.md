<div align="center">

# GienPhim Frontend — Movie Streaming UI

> Modern React 19 & Vite 8 streaming SPA featuring Netflix-inspired UX, multi-provider movie aggregation (KKPhim & OPhim) with automatic circuit-breaker fallback, Artplayer HLS playback with Persistent PiP, 5-language i18n, and multi-profile account sync.

[![React](https://img.shields.io/badge/React-19.2.5-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.0.9-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![React Router](https://img.shields.io/badge/React%20Router-7.14.2-CA4245?style=flat-square&logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Artplayer](https://img.shields.io/badge/Player-Artplayer%20%2B%20HLS.js-FF6B00?style=flat-square)](https://artplayer.org/)
[![i18n](https://img.shields.io/badge/i18n-5%20Languages-10B981?style=flat-square)](#2-core-capabilities)
[![Providers](https://img.shields.io/badge/Providers-KKPhim%20%2B%20OPhim-E50914?style=flat-square)](#3-high-level-architecture)

[System Overview](#1-system-overview) · [Core Capabilities](#2-core-capabilities) · [Architecture](#3-high-level-architecture) · [Tech Stack](#4-tech-stack) · [Quickstart](#5-quickstart-guide) · [Documentation Hub](#6-documentation-hub)

</div>

---

## 1. System Overview

**GienPhim Frontend** (`GienPhim_UI_Netflix`) is the client-side Single Page Application (SPA) for the GienPhim movie streaming platform. It pairs a high-contrast, responsive Netflix-inspired UI with a resilient multi-provider catalog layer and full account synchronization against **GienPhim Backend** (`GienPhim_Be_Netflix`).

Because upstream film metadata APIs can experience downtime or have differing slugs, the frontend abstracts all movie queries behind a unified `movieService` layer supporting **KKPhim** (primary in `auto` mode) and **OPhim** (fallback), while scoping user favorites and watch history by `(slug, source)` so personal lists never collide or break when switching servers.

---

## 2. Core Capabilities

* **Multi-Provider Aggregation & Circuit Breaker**:
  * Supports `auto` (KKPhim primary → OPhim fallback with 5-minute failure cooldown), `kkphim`, and `ophim` modes switchable live in `SettingsModal`.
  * Normalizes catalog lists, filters (`type`, `category`, `country`, `year`, `sort_lang`, `sort_field`), search results, franchise/related series matching, and CDN image paths via `mediaUtils.js`.
* **Artplayer + HLS.js Playback & Persistent PiP**:
  * Adaptive HLS streaming (`hls.js`), keyboard shortcuts, mobile orientation lock, screen wake lock (`useWakeLock`), and cross-route floating Picture-in-Picture (`PersistentPlayer`, `MiniPlayer`, `PiPContext`).
* **Multi-Profile Auth & Cross-Server Persistence**:
  * In-memory JWT access tokens + HttpOnly refresh token queue (`api.js`), profile selection with PIN verification, and server-aware **Favorites & Watch History** (`MyListHistoryPage`) with a **Current Server / Other Server** switcher and offline snapshot fallbacks.
* **5-Language Internationalization & Dual Routing**:
  * Full localization across **Vietnamese (`vi`)**, **English (`en`)**, **Japanese (`ja`)**, **Korean (`ko`)**, and **Chinese (`zh`)**, plus dual-slug SEO routes (`/phim/:slug` & `/movie/:slug`, `/xem-phim/:slug` & `/watch/:slug`).
* **Mobile-First Touch & Gesture UX**:
  * Imperative horizontal touch swipe on `HeroBanner`, centered mobile thumbnail strip, accessible tap targets on `FranchiseSection` and `SpotlightSection`, and `useIsMobile` reactive breakpoint detection.
* **Dynamic Themes & Support System**:
  * Switchable theme presets (`ThemeContext`, `useAutoTheme`), scheduled announcement bars/popups, and user support ticket submission/tracking (`MyTicketsPage`, `ModeratorPage`).

---

## 3. High-Level Architecture

```mermaid
flowchart LR
    UI["React 19 Pages & Components"] --> Service["movieService.js (Auto / Circuit Breaker)"]
    Service -->|Primary| KK["kkphimProvider (phimapi.com)"]
    Service -->|Fallback| OP["ophimProvider (ophim1.com)"]
    UI --> Player["Artplayer + HLS.js + PiPContext"]
    UI --> Api["Axios Client (api.js + Refresh Queue)"]
    Api -->|REST + Bearer JWT| BE["GienPhim Backend API"]
    BE --> DB[("MySQL (slug, source)")]
```

---

## 4. Tech Stack

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React & React DOM | 19.2.5 | Component-based SPA rendering |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | 8.0.9 | Fast HMR dev server & production bundler |
| **Routing** | React Router DOM | 7.14.2 | Client-side dual-language routing |
| **Video & Streaming** | `artplayer`, `hls.js` | 5.4.0 / 1.6.16 | Custom player UI & adaptive HLS playback |
| **HTTP Client** | Axios | 1.16.0 | Backend REST client with 401 refresh queue |
| **Icons & Content** | `lucide-react`, `react-markdown`, `remark-gfm` | 1.14.0 / 10.1.0 / 4.0.1 | Vector icons & GFM markdown rendering |
| **Linting** | ESLint | 9.39.4 | Code quality & React Hooks rules |

---

## 5. Quickstart Guide

### Prerequisites

* **Node.js** `18.x+` and **npm**
* Running **GienPhim Backend** instance (`http://localhost:3000` by default)

### Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (.env)
# Set VITE_API_URL, VITE_KKPHIM_BASE_URL, VITE_KKPHIM_CDN_IMAGE, VITE_OPHIM_BASE_URL, VITE_OPHIM_CDN_IMAGE

# 3. Start Vite development server
npm run dev

# 4. Build for production
npm run build
```

Open `http://localhost:5173` in your browser. For full environment and Vercel deployment details, see [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

---

## 6. Documentation Hub

| Document | Scope |
| :--- | :--- |
| **[System Design](docs/SYSTEM_DESIGN.md)** | SPA module structure, multi-provider fallback & circuit breaker, Artplayer/PiP, mobile touch UX, i18n |
| **[API Integration](docs/API_INTEGRATION.md)** | Backend Axios client, dual-token refresh queue, `(slug, source)` contract, provider normalization |
| **[Deployment Guide](docs/DEPLOYMENT_GUIDE.md)** | Environment variables, local & production builds, Vercel SPA routing, troubleshooting |
| **[KKPhim API Reference](docs/kkphim-api.md)** | Upstream KKPhim (`phimapi.com`) endpoint, filter, and response schema reference |
| **[OPhim API Reference](docs/ophim-api.md)** | Upstream OPhim (`ophim1.com`) endpoint and response schema reference |
| **[Changelog](CHANGELOG.md)** | Chronological release notes and feature/fix history |
