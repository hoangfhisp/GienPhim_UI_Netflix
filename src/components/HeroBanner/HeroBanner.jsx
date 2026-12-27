import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getMovieImages } from '@/services/movieService';
import ImageWithFallback from '@/components/ImageWithFallback/ImageWithFallback';
import './HeroBanner.css';
import { getPath, useLang } from '@/utils/lang';

const stripHtml = (html = '') => html.replace(/<[^>]*>/g, '').trim();

const PlaySvg = () => (
  <svg viewBox="0 0 24 24" width="18" height="18">
    <path d="M8 5v14l11-7z" fill="currentColor" />
  </svg>
);

const InfoSvg = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none"
    stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="8" strokeWidth="3.5" />
    <line x1="12" y1="12" x2="12" y2="16" />
  </svg>
);

const StarSvg = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="#f5c518">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

const MapPinSvg = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
    <circle cx="12" cy="10" r="3"></circle>
  </svg>
);

const ClockSvg = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const AUTO_INTERVAL = 8000;

/**
 * Chọn backdrop tốt nhất từ danh sách ảnh TMDB:
 * 1. Ưu tiên ảnh không có chữ (!iso_639_1)
 * 2. Chọn ảnh có độ phân giải (width) cao nhất
 */
const pickBestBackdrop = (images = []) => {
  const candidates = images.filter(img => img.type === 'backdrop' && img.file_path);
  if (!candidates.length) return null;

  const clean = candidates.filter(img => !img.iso_639_1);
  const pool = clean.length > 0 ? clean : candidates;

  return pool.reduce((best, cur) =>
    (cur.width || 0) > (best.width || 0) ? cur : best
  );
};

/** Chọn kích thước TMDB phù hợp với viewport để tránh tải ảnh 4K trên màn hình nhỏ */
const getBackdropBaseUrl = (sizes = {}) => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1920;
  if (vw <= 768) return sizes.w780 || sizes.w1280 || sizes.original || 'https://image.tmdb.org/t/p/w780';
  if (vw <= 1280) return sizes.w1280 || sizes.original || 'https://image.tmdb.org/t/p/w1280';
  return sizes.original || sizes.w1280 || 'https://image.tmdb.org/t/p/w1280';
};

/**
 * HeroBanner
 * Props:
 *   movies  {Array}   – list (max 8 shown)
 *   loading {boolean}
 */
export default function HeroBanner({ movies = [], loading = false }) {
  const { t } = useLang();
  const items = useMemo(() => movies.slice(0, 8), [movies]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [backdropCache, setBackdropCache] = useState({});
  const fetchedSlugsRef = useRef(new Set());
  const isMountedRef = useRef(true);
  const timerRef = useRef(null);
  const thumbsRef = useRef(null);
  const touchRef = useRef({ startX: 0, startY: 0, deltaX: 0, isHorizontal: false, ignore: false });

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Progressive prefetch: chỉ gọi getMovieImages cho slide hiện tại và slide kế tiếp
  useEffect(() => {
    if (!items.length) return;

    const indices = items.length > 1
      ? [activeIdx, (activeIdx + 1) % items.length]
      : [activeIdx];

    indices.forEach(idx => {
      const movie = items[idx];
      if (!movie?.slug || fetchedSlugsRef.current.has(movie.slug)) return;
      fetchedSlugsRef.current.add(movie.slug);

      getMovieImages(movie.slug)
        .then(res => {
          if (!isMountedRef.current) return;
          if (res?.success && res.data?.images) {
            const backdrop = pickBestBackdrop(res.data.images);
            if (backdrop) {
              const baseUrl = getBackdropBaseUrl(res.data.image_sizes?.backdrop);
              const fullUrl = `${baseUrl}${backdrop.file_path}`;
              // Preload ảnh HD trước khi cập nhật state để tránh nháy skeleton khi nâng cấp ảnh
              const preloader = new Image();
              preloader.onload = () => {
                if (isMountedRef.current) {
                  setBackdropCache(prev => ({ ...prev, [movie.slug]: fullUrl }));
                }
              };
              preloader.src = fullUrl;
            }
          }
        })
        .catch(() => {});
    });
  }, [items, activeIdx]);

  const goTo = useCallback((idx) => {
    setActiveIdx(idx);
  }, []);

  const next = useCallback(() => {
    setActiveIdx(i => (i + 1) % items.length);
  }, [items.length]);

  const prev = useCallback(() => {
    setActiveIdx(i => (i - 1 + items.length) % items.length);
  }, [items.length]);

  const handleTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return;
    if (e.target.closest('.hero__thumbs')) {
      touchRef.current.ignore = true;
      return;
    }
    const t0 = e.touches[0];
    touchRef.current = {
      startX: t0.clientX,
      startY: t0.clientY,
      deltaX: 0,
      isHorizontal: false,
      ignore: false,
    };
  }, []);

  const handleTouchMove = useCallback((e) => {
    const tr = touchRef.current;
    if (tr.ignore || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - tr.startX;
    const dy = e.touches[0].clientY - tr.startY;
    if (!tr.isHorizontal && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      if (Math.abs(dx) > Math.abs(dy)) {
        tr.isHorizontal = true;
      } else {
        tr.ignore = true;
        return;
      }
    }
    if (tr.isHorizontal) {
      tr.deltaX = dx;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    const tr = touchRef.current;
    if (!tr.ignore && tr.isHorizontal && Math.abs(tr.deltaX) >= 45 && items.length > 1) {
      if (tr.deltaX < 0) next();
      else prev();
    }
    touchRef.current = { startX: 0, startY: 0, deltaX: 0, isHorizontal: false, ignore: false };
  }, [items.length, next, prev]);

  useEffect(() => {
    if (window.innerWidth > 767 || !thumbsRef.current) return;
    const container = thumbsRef.current;
    const activeEl = container.children[activeIdx];
    if (!activeEl) return;
    const targetLeft = activeEl.offsetLeft - (container.clientWidth - activeEl.offsetWidth) / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activeIdx]);

  /* Auto-advance – luôn chạy, không pause khi hover */
  useEffect(() => {
    if (!items.length) return;
    timerRef.current = setTimeout(next, AUTO_INTERVAL);
    return () => clearTimeout(timerRef.current);
  }, [activeIdx, items.length, next]);

  if (loading) {
    return (
      <div className="hero">
        <div className="hero__skeleton">
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  if (!items.length) return null;

  const movie = items[activeIdx];

  /* Ưu tiên ảnh từ TMDB Cache -> thumb_url -> poster_url */
  const posterSrc = (m) => {
    if (backdropCache[m?.slug]) return backdropCache[m.slug];
    if (m?.thumb_url && m.thumb_url !== '/placeholder.jpg') return m.thumb_url;
    if (m?.poster_url && m.poster_url !== '/placeholder.jpg') return m.poster_url;
    return '/placeholder.jpg';
  };

  /* Meta info */
  const countries = movie?.country?.map(c => c.name).join(', ') || '';
  const imdb      = movie?.imdb?.vote_average;
  const tmdb      = movie?.tmdb?.vote_average;
  const desc      = stripHtml(movie?.content || movie?.description || '');

  return (
    <section
      className="hero"
      aria-label={t.common.featuredMovies}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Crossfade backdrops */}
      <div className="hero__backdrop-wrap" aria-hidden="true">
        {items.map((m, i) => (
          <ImageWithFallback
            key={m.id || m.slug || m._id || i}
            wrapperClassName={`hero__backdrop ${i === activeIdx ? 'visible' : ''}`}
            className="hero__backdrop-img"
            src={posterSrc(m)}
            alt=""
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>

      <div className="hero__grad-left"   aria-hidden="true" />
      <div className="hero__grad-bottom" aria-hidden="true" />

      {/* Content */}
      <div className="hero__content">
        <div className="hero__text" key={movie.id || movie.slug || movie._id}>

          {/* Badges */}
          <div className="hero__badge-row">
            {imdb > 0 && (
              <span className="hero__badge hero__badge--imdb">
                <span className="imdb-text">IMDb:</span> {imdb.toFixed(1)}
              </span>
            )}
            {movie.episode_current && (
              <span className="hero__badge hero__badge--ep">{movie.episode_current}</span>
            )}
            {movie.year && <span className="hero__badge">{movie.year}</span>}
            {movie.quality && (
              <span className="hero__badge hero__badge--quality">{movie.quality}</span>
            )}
            {movie.lang && <span className="hero__badge">{movie.lang}</span>}
          </div>

          {/* Title */}
          <h1 className="hero__title">{movie.name}</h1>

          {movie.origin_name && (
            <p className="hero__origin">{movie.origin_name}</p>
          )}

          {/* Genre tags */}
          {movie.category?.length > 0 && (
            <div className="hero__tags">
              {movie.category.map((c) => (
                <Link
                  key={c.id || c.slug}
                  to={`${getPath('category')}/${c.slug}`}
                  className="hero__tag"
                  onClick={(e) => e.stopPropagation()}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}

          {/* Meta row: thời lượng / quốc gia / rating */}
          {(movie.time || countries || tmdb > 0) && (
            <div className="hero__meta">
              {movie.time && (
                <span className="hero__meta-item hero__meta-item--time">
                  <ClockSvg /> {movie.time}
                </span>
              )}
              {countries && (
                <span className="hero__meta-item hero__meta-item--land">
                  <MapPinSvg /> {countries}
                </span>
              )}
              {!imdb && tmdb > 0 && (
                <span className="hero__meta-item hero__meta-item--tmdb">
                  ★ TMDB {tmdb.toFixed(1)}
                </span>
              )}
            </div>
          )}

          {/* Description – nếu có (từ detail endpoint) */}
          {desc && <p className="hero__desc">{desc}</p>}

          {/* Actions */}
          <div className="hero__actions">
            <Link to={`${getPath('watch')}/${movie.slug}`} className="hero__play-btn">
              <PlaySvg /> {t.myList.watchNow}
            </Link>
            <Link to={`${getPath('movie')}/${movie.slug}`} className="hero__info-btn">
              <InfoSvg /> {t.common.info}
            </Link>
          </div>
        </div>
      </div>

      {/* Thumbnail strip – ẩn trên mobile bằng CSS */}
      <div className="hero__thumbs" ref={thumbsRef} aria-label={t.common.selectMovie}>
        {items.map((m, i) => (
          <button
            key={m.id || m.slug || m._id || i}
            type="button"
            className={`hero__thumb-wrap ${i === activeIdx ? 'active' : ''}`}
            title={m.name}
            onClick={(e) => { goTo(i); e.currentTarget.blur(); }}
          >
            <ImageWithFallback
              src={(m.poster_url && m.poster_url !== '/placeholder.jpg') ? m.poster_url : (m.thumb_url || '/placeholder.jpg')}
              alt={m.name}
              className="hero__thumb-img"
            />
          </button>
        ))}
      </div>
    </section>
  );
}
