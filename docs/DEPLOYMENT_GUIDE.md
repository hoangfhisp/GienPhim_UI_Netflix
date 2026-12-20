# Deployment Guide — GienPhim Frontend

Environment configuration, local build instructions, Vercel SPA deployment, and troubleshooting for `GienPhim_UI_Netflix`.

---

## 1. Environment Variables

All environment variables are centralized in `src/config/env.config.js` using Vite's `import.meta.env` prefix (`VITE_*`).

| Variable | Default (Dev Fallback) | Production Example | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:3000` | `https://api.gienphim.site` | GienPhim Backend REST API base URL |
| `VITE_KKPHIM_BASE_URL` | `https://phimapi.com` | `https://phimapi.com` | KKPhim upstream API base URL |
| `VITE_KKPHIM_CDN_IMAGE` | `https://phimimg.com` | `https://phimimg.com` | KKPhim image CDN base URL |
| `VITE_OPHIM_BASE_URL` | `https://ophim1.com` | `https://ophim1.com` | OPhim upstream API base URL |
| `VITE_OPHIM_CDN_IMAGE` | `https://img.ophim.live/uploads/movies` | `https://img.ophim.live/uploads/movies` | OPhim image CDN base URL |
| `VITE_APP_VERSION` | `undefined` | `2.3.3` | App version displayed in UI/metadata |

> [!NOTE]
> Legacy variables `VITE_API_BASE` and `VITE_CDN_IMAGE` remain supported as fallbacks for `OPHIM_BASE_URL` and `OPHIM_CDN_IMAGE` in `env.config.js`.

### Example `.env` (Local Development)

```env
VITE_API_URL=http://localhost:3000
VITE_KKPHIM_BASE_URL=https://phimapi.com
VITE_KKPHIM_CDN_IMAGE=https://phimimg.com
VITE_OPHIM_BASE_URL=https://ophim1.com
VITE_OPHIM_CDN_IMAGE=https://img.ophim.live/uploads/movies
VITE_APP_VERSION=2.3.3
```

---

## 2. Build & Verification Commands

```bash
# Install dependencies
npm install

# Start local dev server (HMR on http://localhost:5173)
npm run dev

# Run ESLint checks
npm run lint

# Build production bundle into dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## 3. Vercel SPA Deployment

`vercel.json` configures a catch-all rewrite so React Router v7 client-side routes (e.g., `/phim/:slug`, `/watch/:slug`, `/my-list`) resolve directly to `/index.html` without 404 errors on page refresh:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

### Vercel Project Settings
* **Framework Preset**: `Vite`
* **Build Command**: `npm run build`
* **Output Directory**: `dist`
* **Environment Variables**: Configure all `VITE_*` variables above in Vercel Project Settings → Environment Variables before deploying.

---

## 4. Troubleshooting

| Symptom | Cause | Resolution |
| :--- | :--- | :--- |
| **Movie images fail to load on KKPhim** | Missing `VITE_KKPHIM_CDN_IMAGE` in production env | Set `VITE_KKPHIM_CDN_IMAGE=https://phimimg.com` and rebuild |
| **OPhim requests return 404 / timeout** | Upstream OPhim domain blocked or down | Keep server setting on `Auto` (prioritizes KKPhim with 5-min cooldown) or select `KKPhim` in Settings |
| **401 loop or missing profile on API calls** | `VITE_API_URL` domain mismatch blocking `HttpOnly` cookies | Ensure Frontend and Backend share compatible CORS & cookie settings (`CLIENT_URL` in Backend `.env`) |
| **404 on browser refresh in production** | Static host missing SPA fallback | Verify `vercel.json` rewrite rule is active |
