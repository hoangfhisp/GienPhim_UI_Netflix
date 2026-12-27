import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, Navigate } from 'react-router-dom';
import movieService, {
  parseItems, imgUrl, getYouTubeEmbed,
} from '@/services/movieService';
import { useFavorite } from '@/hooks/useFavorite';
import MovieRow from '@/components/MovieRow/MovieRow';
import EpisodeList from '@/components/EpisodeList/EpisodeList';
import ImageWithFallback from '@/components/ImageWithFallback/ImageWithFallback';
import './MovieDetailPage.css';
import { getPath, useLang } from '@/utils/lang';
import NotFoundPage from '@/pages/NotFoundPage';


/* ─── Netflix-style Icons ─── */
const IconPlay = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M5 3l14 9-14 9V3z" />
  </svg>
);
const IconBookmark = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
  </svg>
);
const IconFilm = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" /><line x1="7" y1="2" x2="7" y2="22" /><line x1="17" y1="2" x2="17" y2="22" />
    <line x1="2" y1="12" x2="22" y2="12" /><line x1="2" y1="7" x2="7" y2="7" /><line x1="2" y1="17" x2="7" y2="17" />
    <line x1="17" y1="17" x2="22" y2="17" /><line x1="17" y1="7" x2="22" y2="7" />
  </svg>
);
const IconChevRight = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);
const IconChevronLeft = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: '0 auto' }}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const IconChevronRight = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: '0 auto' }}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export default function MovieDetailPage() {
  const { t } = useLang();

  const TYPE_MAP = { series: t.movieDetail.typeSeries, single: t.movieDetail.typeSingle, hoathinh: t.movieDetail.typeHoatHinh, tvshows: t.movieDetail.typeTvshows };
  const TABS = [
    { id: 'info', label: t.movieDetail.tabInfo },
    { id: 'cast', label: t.movieDetail.tabCast },
    { id: 'trailer', label: t.movieDetail.tabTrailer },
    { id: 'gallery', label: t.movieDetail.tabGallery },
  ];
  const { slug } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [breadcrumb, setBreadcrumb] = useState([]);
  const [images, setImages] = useState([]);
  const [cast, setCast] = useState([]);

  const { isSaved, saveLoading, handleSaveMovie } = useFavorite(slug, movie?.provider);
  const [profileBaseUrl, setProfileBaseUrl] = useState('');
  const [kwRelated, setKwRelated] = useState([]);
  const [catRelated, setCatRelated] = useState([]);
  const [countryRelated, setCountryRelated] = useState([]);
  const [loadedSlug, setLoadedSlug] = useState(null);
  const [tab, setTab] = useState('info');
  const [lightbox, setLightbox] = useState(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const galleryRowRef = useRef(null);

  const updateScrollButtons = useCallback(() => {
    if (!galleryRowRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = galleryRowRef.current;
    setCanScrollLeft(scrollLeft > 15);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 15);
  }, []);

  useEffect(() => {
    if (tab === 'gallery') {
      const timer = setTimeout(updateScrollButtons, 100);
      return () => clearTimeout(timer);
    }
  }, [tab, images, updateScrollButtons]);

  useEffect(() => {
    let cancelled = false;
    let relatedTimer = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    movieService.getMovieDetail(slug)
      .then(r => {
        if (cancelled) return;
        const item = r?.movie ? { ...r.movie, episodes: r.episodes } : (r?.data?.item || r?.data);
        const bc = (r?.breadCrumb || r?.data?.breadCrumb) ?? [];
        if (!item) {
          setMovie(null);
          setLoadedSlug(slug);
          return;
        }
        setTab('info');
        setDescExpanded(false);
        setImages([]);
        setCast([]);
        setCatRelated([]);
        setCountryRelated([]);
        setKwRelated([]);
        setMovie(item);
        setBreadcrumb(bc);
        setLoadedSlug(slug);
        document.title = `${item.name}${item.year ? ` (${item.year})` : ''} - GienPhim`;

        relatedTimer = setTimeout(() => {
          if (cancelled) return;
          const cat = item.category?.[0]?.slug;
          if (cat) {
            movieService.getByCategory(cat, { page: 1, limit: 16 })
              .then(r2 => { if (!cancelled) setCatRelated(parseItems(r2).filter(m => m.slug !== slug)); })
              .catch(() => { });
          }

          const country = item.country?.[0]?.slug;
          if (country) {
            movieService.getByCountry(country, { page: 1, limit: 16 })
              .then(rC => { if (!cancelled) setCountryRelated(parseItems(rC).filter(m => m.slug !== slug)); })
              .catch(() => { });
          }

          movieService.getRelatedMoviesByKeywords(slug, slug)
            .then(items => { if (!cancelled) setKwRelated(items); })
            .catch(() => { });
        }, 250);
      })
      .catch(() => {
        if (cancelled) return;
        setMovie(null);
        setLoadedSlug(slug);
      });

    return () => {
      cancelled = true;
      if (relatedTimer) clearTimeout(relatedTimer);
    };
  }, [slug]);

  useEffect(() => {
    if (tab !== 'gallery' || !movie || images.length > 0) return;
    let cancelled = false;

    movieService.getMovieImages(slug)
      .then(r3 => {
        if (cancelled) return;
        const data = r3?.data || r3 || {};
        const sizes = data.image_sizes || {};

        const backdropBase = sizes.backdrop?.w780 || sizes.backdrop?.w1280 || sizes.backdrop?.original || 'https://image.tmdb.org/t/p/w780';
        const backdropFull = sizes.backdrop?.original || backdropBase;
        const posterBase = sizes.poster?.w500 || sizes.poster?.w780 || sizes.poster?.original || 'https://image.tmdb.org/t/p/w500';
        const posterFull = sizes.poster?.original || posterBase;

        const rawList = data.images || data.items || [];
        const formatted = rawList.map((img, idx) => {
          const type = img.type || (img.aspect_ratio && img.aspect_ratio < 1 ? 'poster' : 'backdrop');
          const fp = img.file_path || img.filename || img.src || '';
          const isFull = fp.startsWith('http');

          let src = fp;
          let fullSrc = fp;

          if (!isFull && fp) {
            if (type === 'poster') {
              src = `${posterBase}${fp}`;
              fullSrc = `${posterFull}${fp}`;
            } else {
              src = `${backdropBase}${fp}`;
              fullSrc = `${backdropFull}${fp}`;
            }
          }

          return {
            key: fp || idx,
            type,
            src,
            fullSrc,
            aspectRatio: img.aspect_ratio || (type === 'poster' ? 0.667 : 1.778),
          };
        });

        // Trộn ảnh dọc (poster) và ảnh ngang (backdrop) xen kẽ tự nhiên
        const backdrops = formatted.filter(img => img.type === 'backdrop');
        const posters = formatted.filter(img => img.type === 'poster');

        const mixed = [];
        let bIdx = 0;
        let pIdx = 0;

        while (bIdx < backdrops.length || pIdx < posters.length) {
          if (bIdx < backdrops.length) mixed.push(backdrops[bIdx++]);
          if (bIdx < backdrops.length) mixed.push(backdrops[bIdx++]);
          if (pIdx < posters.length) mixed.push(posters[pIdx++]);
        }

        setImages(mixed.length > 0 ? mixed : formatted);
      })
      .catch(() => { });

    return () => { cancelled = true; };
  }, [tab, slug, movie, images.length]);

  useEffect(() => {
    if (tab !== 'cast' || !movie || cast.length > 0) return;
    let cancelled = false;

    movieService.getMoviePeoples(slug)
      .then(rP => {
        if (cancelled) return;
        if (rP.success && rP.data) {
          setCast(rP.data.peoples || []);
          setProfileBaseUrl(rP.data.profile_sizes?.original || 'https://image.tmdb.org/t/p/original');
        }
      })
      .catch(() => { });

    return () => { cancelled = true; };
  }, [tab, slug, movie, cast.length]);

  const isLoading = loadedSlug !== slug;

  if (isLoading) return (
    <div className="movie-detail">
      <div className="md-hero md-hero--skeleton">
        <div className="md-breadcrumb">
          <div className="skeleton" style={{ width: 220, height: 14, borderRadius: 4 }} />
        </div>
        <div className="md-hero__content">
          <div className="md-hero__poster">
            <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: 12 }} />
          </div>
          <div className="md-hero__info">
            <div className="skeleton" style={{ width: '60%', maxWidth: 420, height: 40, borderRadius: 8, marginBottom: 12 }} />
            <div className="skeleton" style={{ width: '35%', maxWidth: 240, height: 18, borderRadius: 6, marginBottom: 20 }} />
            <div className="md-skeleton-lines">
              <div className="skeleton" style={{ width: '100%', height: 14, borderRadius: 4 }} />
              <div className="skeleton" style={{ width: '92%', height: 14, borderRadius: 4 }} />
              <div className="skeleton" style={{ width: '74%', height: 14, borderRadius: 4 }} />
            </div>
            <div className="md-skeleton-actions">
              <div className="skeleton" style={{ width: 140, height: 44, borderRadius: 8 }} />
              <div className="skeleton" style={{ width: 110, height: 44, borderRadius: 8 }} />
            </div>
          </div>
        </div>
      </div>
      <div className="md-body">
        <div className="md-skeleton-tabs">
          <div className="skeleton" style={{ width: 92, height: 34, borderRadius: 20 }} />
          <div className="skeleton" style={{ width: 92, height: 34, borderRadius: 20 }} />
          <div className="skeleton" style={{ width: 92, height: 34, borderRadius: 20 }} />
          <div className="skeleton" style={{ width: 92, height: 34, borderRadius: 20 }} />
        </div>
        <div className="md-skeleton-lines" style={{ paddingTop: 24, maxWidth: 680 }}>
          <div className="skeleton" style={{ width: '80%', height: 18, borderRadius: 6 }} />
          <div className="skeleton" style={{ width: '65%', height: 18, borderRadius: 6 }} />
          <div className="skeleton" style={{ width: '72%', height: 18, borderRadius: 6 }} />
        </div>
      </div>
    </div>
  );

  if (!movie) return <NotFoundPage />;

  const hasWatch = movie.episodes?.some(server =>
    server.server_data?.some(ep => ep.link_embed || ep.link_m3u8)
  );

  const firstServer = hasWatch ? movie.episodes?.[0] : null;
  const firstEp = firstServer?.server_data?.[0];
  const sourceQuery = movie.provider ? `&source=${encodeURIComponent(movie.provider)}` : '';
  const watchUrl = firstEp ? `${getPath('watch')}/${slug}?ep=${firstEp.slug}&server=0${sourceQuery}` : null;

  const backdrop = imgUrl(movie.thumb_url || movie.poster_url);
  const verticalImg = imgUrl(movie.poster_url || movie.thumb_url);
  const horizontalImg = imgUrl(movie.thumb_url || movie.poster_url);

  const imdbScore = movie.imdb?.vote_average;
  const tmdbScore = movie.tmdb?.vote_average;

  const rawDesc = movie.content?.replace(/<[^>]+>/g, '') || '';
  const shortDesc = rawDesc.slice(0, 240);

  const trailerEmbed = getYouTubeEmbed(movie.trailer_url);

  return (
    <div className="movie-detail">

      <div className="md-hero">
        <ImageWithFallback
          src={backdrop}
          alt=""
          wrapperClassName="md-hero__bg md-hero__bg--desktop"
          className="md-hero__bg-img"
        />
        <ImageWithFallback
          src={verticalImg}
          alt=""
          wrapperClassName="md-hero__bg md-hero__bg--mobile"
          className="md-hero__bg-img"
        />
        <div className="md-hero__overlay" />

        <div className="md-breadcrumb">
          <Link to={getPath('home')} className="md-breadcrumb__item">{t.movieDetail.home}</Link>
          {breadcrumb.filter(b => !b.isCurrent).map((b, i) => (
            <span key={i} className="md-breadcrumb__item">
              <IconChevRight />
              <Link to={b.slug}>{b.name}</Link>
            </span>
          ))}
          {movie.name && (
            <span className="md-breadcrumb__item md-breadcrumb__item--current">
              <IconChevRight /> {movie.name}
            </span>
          )}
        </div>

        <div className="md-hero__content">
          <div className="md-hero__poster">
            <ImageWithFallback
              src={verticalImg}
              alt={movie.name}
              wrapperClassName="md-hero__poster-desktop"
              className="md-hero__poster-img"
            />
            <ImageWithFallback
              src={horizontalImg}
              alt={movie.name}
              wrapperClassName="md-hero__poster-mobile"
              className="md-hero__poster-img"
            />
            {movie.quality && <span className="md-quality-badge">{movie.quality}</span>}
            {movie.chieurap && <span className="md-cinema-badge">{t.movieDetail.cinema}</span>}
          </div>

          <div className="md-hero__info">
            <h1 className="md-hero__title">{movie.name}</h1>
            {movie.origin_name && (
              <p className="md-hero__origin">{movie.origin_name}</p>
            )}


            <div className="md-hero__desc">
              {descExpanded ? (
                <div className="md-desc-box">
                  <p>{rawDesc}</p>
                  <button className="md-desc-toggle" onClick={() => setDescExpanded(false)}>
                    {t.movieDetail.collapse}
                  </button>
                </div>
              ) : (
                <p>
                  {shortDesc}
                  {rawDesc.length > 240 && (
                    <button className="md-desc-toggle" onClick={() => setDescExpanded(true)}>
                      {t.movieDetail.seeMore}
                    </button>
                  )}
                </p>
              )}
            </div>

            <div className="md-hero__actions">
              {watchUrl && (
                <button className="md-btn md-btn--primary" onClick={() => navigate(watchUrl)}>
                  <IconPlay /> {t.movieDetail.watchMovie}
                </button>
              )}
              <button
                className={`md-btn md-btn--ghost ${isSaved ? 'saved' : ''}`}
                onClick={handleSaveMovie}
                disabled={saveLoading}
              >
                <IconBookmark />
                {isSaved ? t.movieDetail.saved : t.movieDetail.save}
              </button>
              {trailerEmbed && (
                <button
                  className="md-btn md-btn--ghost"
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setTab('trailer');
                    setTimeout(() => {
                      const trailerSec = document.querySelector('.md-tabs');
                      if (trailerSec) trailerSec.scrollIntoView({ behavior: 'smooth' });
                    }, 80);
                  }}
                >
                  <IconFilm /> Trailer
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="md-body">

        {/* TABS */}
        <div className="md-tabs">
          <div className="md-tabs__inner">
            {TABS.map(t => (
              <button
                key={t.id}
                className={`md-tabs__btn${tab === t.id ? ' active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB CONTENT – centered */}
        <div className="md-tab-content">
          <div className={`md-tab-inner ${tab === 'gallery' ? 'md-tab-inner--wide' : ''}`}>

            {/* Thông tin */}
            {tab === 'info' && (
              <div className="md-info-grid">
                <InfoRow label={t.movieDetail.originalName} value={movie.origin_name} />
                <InfoRow label={t.movieDetail.year} value={movie.year} />
                <InfoRow label={t.movieDetail.status} value={movie.episode_current} />
                <InfoRow label={t.movieDetail.totalEpisodes} value={movie.episode_total} />
                <InfoRow label={t.movieDetail.duration} value={movie.time} />
                <InfoRow label={t.movieDetail.quality} value={movie.quality} />
                <InfoRow label={t.movieDetail.language} value={movie.lang} />
                <InfoRow label={t.movieDetail.movieType} value={TYPE_MAP[movie.type] || movie.type} />
                {imdbScore > 0 && (
                  <InfoRow label={t.movieDetail.imdbScore} value={<span className="score-imdb">{imdbScore.toFixed(1)}</span>} />
                )}
                {tmdbScore > 0 && (
                  <InfoRow label={t.movieDetail.tmdbScore} value={<span className="score-tmdb">{tmdbScore.toFixed(1)}</span>} />
                )}
                <InfoRow label={t.movieDetail.genres}
                  value={movie.category?.map(c => (
                    <Link key={c.id} to={`${getPath('category')}/${c.slug}`} className="md-link">{c.name}</Link>
                  ))}
                />
                <InfoRow label={t.movieDetail.country}
                  value={movie.country?.map(c => (
                    <Link key={c.id} to={`${getPath('country')}/${c.slug}`} className="md-link">{c.name}</Link>
                  ))}
                />
                {movie.director?.length > 0 && (
                  <InfoRow label={t.movieDetail.director} value={movie.director.join(', ')} />
                )}
                {movie.view > 0 && (
                  <InfoRow label={t.movieDetail.views} value={Number(movie.view).toLocaleString()} />
                )}
              </div>
            )}

            {/* Diễn viên */}
            {tab === 'cast' && (
              <div className="md-cast">
                {cast.length > 0 ? cast.map((person, i) => {
                  const avatarUrl = person.profile_path
                    ? (person.profile_path.startsWith('http') ? person.profile_path : `${profileBaseUrl}${person.profile_path}`)
                    : (person.profile_url || person.image || null);

                  return (
                    <div key={i} className="md-cast__item">
                      <div
                        className="md-cast__avatar"
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (avatarUrl) setLightbox(avatarUrl);
                        }}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && avatarUrl) {
                            setLightbox(avatarUrl);
                          }
                        }}
                        style={{ cursor: avatarUrl ? 'pointer' : 'default' }}
                      >
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={person.name}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.opacity = '0';
                              e.currentTarget.parentElement.classList.add('no-img');
                            }}
                          />
                        ) : (
                          <span>{person.name.trim().charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="md-cast__info">
                        <p className="md-cast__name">{person.name}</p>
                        {person.character && <p className="md-cast__char">{person.character}</p>}
                      </div>
                    </div>
                  );
                }) : (
                  /* Fallback to basic names if API has no people data */
                  movie.actor?.length > 0 ? movie.actor.map((name, i) => (
                    <div key={i} className="md-cast__item">
                      <div className="md-cast__avatar">
                        <span>{name.trim().charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="md-cast__info">
                        <p className="md-cast__name">{name}</p>
                      </div>
                    </div>
                  )) : (
                    <p className="md-empty">{t.movieDetail.noCastInfo}</p>
                  )
                )}
              </div>
            )}

            {/* Trailer */}
            {tab === 'trailer' && (
              <div className="md-trailer">
                {trailerEmbed ? (
                  <div className="md-trailer__wrap">
                    <iframe
                      src={trailerEmbed}
                      title={`Trailer – ${movie.name}`}
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <p className="md-empty">{t.movieDetail.noTrailer}</p>
                )}
              </div>
            )}

            {/* Ảnh */}
            {tab === 'gallery' && (
              <div className="md-gallery">
                {(() => {
                  const displayList = images.length > 0
                    ? images
                    : [
                        movie.thumb_url ? { type: 'backdrop', src: imgUrl(movie.thumb_url), fullSrc: imgUrl(movie.thumb_url), key: 'bd', aspectRatio: 1.778 } : null,
                        movie.poster_url ? { type: 'poster', src: imgUrl(movie.poster_url), fullSrc: imgUrl(movie.poster_url), key: 'po', aspectRatio: 0.667 } : null
                      ].filter(Boolean);

                  if (!displayList.length) {
                    return <p className="md-empty">{t.movieDetail.noImages || 'Chưa có hình ảnh nào cho phim này.'}</p>;
                  }

                  return (
                    <div className="md-gallery__wrapper">
                      {canScrollLeft && (
                        <button
                          className="md-gallery__nav md-gallery__nav--left"
                          onClick={() => galleryRowRef.current?.scrollBy({ left: -360, behavior: 'smooth' })}
                          aria-label="Cuộn trái"
                        >
                          <IconChevronLeft />
                        </button>
                      )}

                      <div
                        className="md-gallery__row"
                        ref={galleryRowRef}
                        onScroll={updateScrollButtons}
                      >
                        {displayList.map(img => (
                          <div
                            key={img.key}
                            role="button"
                            tabIndex={0}
                            className={`md-gallery__item md-gallery__item--${img.type}`}
                            style={{
                              aspectRatio: img.aspectRatio ? `${img.aspectRatio}` : (img.type === 'poster' ? '2/3' : '16/9')
                            }}
                            onClick={() => setLightbox(img.fullSrc || img.src)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') setLightbox(img.fullSrc || img.src);
                            }}
                          >
                            <ImageWithFallback src={img.src} alt={`Ảnh ${movie.name}`} />
                          </div>
                        ))}
                      </div>

                      {canScrollRight && (
                        <button
                          className="md-gallery__nav md-gallery__nav--right"
                          onClick={() => galleryRowRef.current?.scrollBy({ left: 360, behavior: 'smooth' })}
                          aria-label="Cuộn phải"
                        >
                          <IconChevronRight />
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

          </div>
        </div>

        {/* LIGHTBOX */}
        {lightbox && (
          <div className="md-lightbox" onClick={() => setLightbox(null)}>
            <img src={lightbox} alt="Phóng to" />
            <button className="md-lightbox__close" onClick={() => setLightbox(null)}>✕</button>
          </div>
        )}

        {/* ── EPISODES ── */}
        {hasWatch && (
          <EpisodeList
            movie={movie}
            onEpClick={(ep, si) => navigate(`${getPath('watch')}/${slug}?ep=${ep.slug}&server=${si}${sourceQuery}`)}
          />
        )}

        {/* ── RELATED – Keyword-based ── */}
        {kwRelated.length > 0 && (
          <section className="md-related">
            <MovieRow
              title={t.movieDetail.relatedMovies}
              items={kwRelated}
            />
          </section>
        )}

        {/* ── RELATED – Same category ── */}
        {catRelated.length > 0 && (
          <section className="md-related">
            <MovieRow
              title={`${t.movieDetail.sameCategory} · ${movie.category?.[0]?.name || ''}`}
              items={catRelated}
              seeAllLink={movie.category?.[0] ? `${getPath('category')}/${movie.category[0].slug}` : getPath('home')}
            />
          </section>
        )}

        {/* ── RELATED – Same country ── */}
        {countryRelated.length > 0 && (
          <section className="md-related">
            <MovieRow
              title={`${t.movieDetail.sameCountry} · ${movie.country?.[0]?.name || ''}`}
              items={countryRelated}
              seeAllLink={movie.country?.[0] ? `${getPath('country')}/${movie.country[0].slug}` : getPath('home')}
            />
          </section>
        )}

      </div>
    </div>
  );
}

/* ── Helper ── */
function InfoRow({ label, value }) {
  if (!value || (Array.isArray(value) && value.length === 0)) return null;
  return (
    <div className="md-info-row">
      <span className="md-info-row__label">{label}</span>
      <span className="md-info-row__value">{value}</span>
    </div>
  );
}
