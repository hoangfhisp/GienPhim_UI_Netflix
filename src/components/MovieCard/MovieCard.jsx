import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import './MovieCard.css';
import { getPath } from '@/utils/lang';

const FALLBACK = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="240" viewBox="0 0 160 240"><rect width="100%" height="100%" fill="%231f1f1f"/><text x="50%" y="50%" fill="%23666" font-size="14" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle">No Image</text></svg>`;

/* ── PlayIcon ── */
const PlaySvg = () => (
  <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
);

/* ═══════════════════════════════════════
   MovieCard  – standard card
   ═══════════════════════════════════════ */
export const MovieCard = memo(function MovieCard({ movie }) {
  const src = movie.poster_url || movie.thumb_url || FALLBACK;
  const [loadedSrc, setLoadedSrc] = useState(null);
  const imgLoaded = loadedSrc === src;

  return (
    <Link
      to={`${getPath('movie')}/${movie.slug}`}
      className="movie-card"
      aria-label={movie.name}
      title={movie.name}
    >
      <div className={`movie-card__img-wrap ${!imgLoaded ? 'skeleton' : ''}`}>
        <img
          className={`movie-card__img ${imgLoaded ? 'loaded' : 'loading'}`}
          src={src}
          alt={movie.name}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedSrc(src)}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK) {
              e.currentTarget.src = FALLBACK;
            }
            setLoadedSrc(src);
          }}
        />
        {movie.quality && (
          <span className="movie-card__quality">{movie.quality}</span>
        )}
        {movie.episode_current && (
          <span className="movie-card__ep">{movie.episode_current}</span>
        )}
        <div className="movie-card__overlay">
          <div className="movie-card__play">
            <PlaySvg />
          </div>
        </div>
      </div>

      <div className="movie-card__info">
        <p className="movie-card__name">{movie.name}</p>
        <p className="movie-card__origin">{movie.origin_name}</p>
      </div>
    </Link>
  );
});

/* ═══════════════════════════════════════
   RankedCard – numbered ranking card
   ═══════════════════════════════════════ */
export const RankedCard = memo(function RankedCard({ movie, rank }) {
  const src = movie.poster_url || movie.thumb_url || FALLBACK;
  const [loadedSrc, setLoadedSrc] = useState(null);
  const imgLoaded = loadedSrc === src;

  return (
    <Link
      to={`${getPath('movie')}/${movie.slug}`}
      className="ranked-card"
      aria-label={`#${rank} ${movie.name}`}
      title={movie.name}
    >
      <span className="ranked-card__rank" aria-hidden="true">{rank}</span>
      <div className={`ranked-card__img-wrap ${!imgLoaded ? 'skeleton' : ''}`}>
        <img
          className={`ranked-card__img ${imgLoaded ? 'loaded' : 'loading'}`}
          src={src}
          alt={movie.name}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedSrc(src)}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK) {
              e.currentTarget.src = FALLBACK;
            }
            setLoadedSrc(src);
          }}
        />
        {movie.quality && (
          <span className="ranked-card__quality">{movie.quality}</span>
        )}
        {movie.episode_current && (
          <span className="ranked-card__ep">{movie.episode_current}</span>
        )}
      </div>
      <div className="ranked-card__info">
        <p className="ranked-card__name">{movie.name}</p>
        <p className="ranked-card__origin">{movie.origin_name}</p>
      </div>
    </Link>
  );
});

/* ── SkeletonRow ── */
export function SkeletonRow({ count = 7 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton skeleton-card__img" />
          <div className="skeleton skeleton-card__line1" />
          <div className="skeleton skeleton-card__line2" />
        </div>
      ))}
    </>
  );
}
