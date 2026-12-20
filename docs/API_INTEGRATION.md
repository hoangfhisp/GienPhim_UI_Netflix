# API Integration — GienPhim Frontend

Reference for Backend REST services, Axios interceptors, multi-source movie persistence, and external provider normalization.

---

## 1. Service Modules Overview

| Module | File | Responsibility |
| :--- | :--- | :--- |
| **Base Client** | `src/services/api.js` | Axios instance (`withCredentials: true`), in-memory JWT attachment, 401 refresh queue |
| **Auth** | `src/services/authApi.js` | Login, logout, refresh token, OTP activation & password reset |
| **User** | `src/services/userApi.js` | User registration & account endpoints |
| **Profile** | `src/services/profileApi.js` | Profile CRUD, PIN verification/toggle, avatar upload, announcement mute |
| **Movie Persistence** | `src/services/movieApi.js` | Source-scoped Favorites & Watch History synced with GienPhim Backend |
| **Movie Catalog** | `src/services/movieService.js` | Multi-provider orchestrator (`kkphimProvider`, `ophimProvider`) with fallback |
| **Announcements** | `src/services/announcementApi.js` | Active public announcements & admin/moderator management |
| **Support** | `src/services/contactApi.js` | Support ticket creation, replies, and status management |

---

## 2. Axios Auth & Refresh Queue (`src/services/api.js`)

* **Access Token Storage**: Stored in module memory (`inMemoryAccessToken`) via `setAccessToken()` / `getAccessToken()` to avoid exposing short-lived JWTs in `localStorage`.
* **Refresh Token**: Stored in an `HttpOnly` cookie sent automatically via `withCredentials: true`.
* **Concurrent 401 Handling**:
  * When an API call returns `401` (excluding `/api/auth/login`, `/api/auth/refresh-token`, and `/switch`), `api.js` sets `isRefreshing = true` and queues concurrent requests in `failedQueue`.
  * A single `POST /api/auth/refresh-token` call refreshes the token, replays all queued requests with the new `Authorization: Bearer <token>`, or clears `selectedProfile` and redirects to `/login` on failure.

---

## 3. Multi-Source Persistence Contract (`src/services/movieApi.js`)

Every favorite and history operation decouples the **upstream provider (`source`)** from the **video stream server index (`server`)**:

* `source`: `'kkphim' | 'ophim'` — defaults to `getEffectiveServer()`.
* `server`: Integer (`0, 1, 2...`) — index of the stream server tab within that movie's episodes.

### Favorites Endpoints

| Method | Backend Endpoint | Parameters / Body |
| :--- | :--- | :--- |
| `getFavorites(page, size, source)` | `GET /api/movies/favorites` | Query: `page`, `size`, `source` |
| `addFavorite(slug, source)` | `POST /api/movies/favorites` | Body: `{ slug, source }` |
| `checkFavorite(slug, source)` | `GET /api/movies/favorites/check/:slug` | Query: `source` |
| `removeFavorite(favoriteId)` | `DELETE /api/movies/favorites` | Body: `{ favoriteId }` |
| `removeFavorites(favoriteIds)` | `DELETE /api/movies/favorites` | Body: `{ favoriteIds }` |

### Watch History Endpoints

| Method | Backend Endpoint | Parameters / Body |
| :--- | :--- | :--- |
| `getHistory(page, size, source)` | `GET /api/movies/history` | Query: `page`, `size`, `source` |
| `saveHistory(slug, episode, episodeSlug, server, timePos, source)` | `POST /api/movies/history` | Body: `{ slug, episode, episodeSlug, server, timePos, source }` |
| `removeHistory(historyId)` | `DELETE /api/movies/history` | Body: `{ historyId }` |
| `removeHistories(historyIds)` | `DELETE /api/movies/history` | Body: `{ historyIds }` |
| `clearAllHistory(source)` | `DELETE /api/movies/history` | Body: `{ deleteAll: true, source }` |

---

## 4. Provider Normalization & Media Helpers

Both `src/services/providers/kkphimProvider.js` and `src/services/providers/ophimProvider.js` return a consistent shape consumed by all pages:

* **List responses**: `{ items, pagination, titlePage }` parsed via `parseItems()` and `parsePagination()` in `src/utils/mediaUtils.js`.
* **Detail responses**: `{ movie, episodes, provider }` where `movie.provider` is `'kkphim'` or `'ophim'`.
* **Image URL Resolution (`imgUrl(path, provider)`)**:
  * Automatically prefixes relative paths with `ENV.KKPHIM_CDN_IMAGE` (`https://phimimg.com`) or `ENV.OPHIM_CDN_IMAGE` (`https://img.ophim.live/uploads/movies`), while passing through absolute `http(s)://` URLs unchanged.
* **Filter Parameter Mapping**:
  * `kkphimProvider.js` maps language list slugs (`phim-long-tien` → `phim-long-tieng`), preserves `LANG_SLUG_TO_SORT_LANG` when combining language + `type` filters, and supports `category`, `country`, `year`, `sort_field`, `sort_type`, and `sort_lang`.

For raw upstream provider schemas, see [KKPhim API Reference](kkphim-api.md) and [OPhim API Reference](ophim-api.md).
