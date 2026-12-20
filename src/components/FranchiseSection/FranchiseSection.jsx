import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import movieService, { imgUrl } from "@/services/movieService";
import ImageWithFallback from "@/components/ImageWithFallback/ImageWithFallback";
import "./FranchiseSection.css";
import { getPath, useLang } from "@/utils/lang";

export default function FranchiseSection({ franchise }) {
  const navigate = useNavigate();
  const { t } = useLang();
  const [activeMovie, setActiveMovie] = useState(null);
  const [activeDetails, setActiveDetails] = useState(null);
  // Dùng để trigger crossfade animation khi đổi phim
  const [contentKey, setContentKey] = useState(0);
  const [bgSrc, setBgSrc] = useState('');
  const [bgVisible, setBgVisible] = useState(true);
  const fetchRef = useRef(null); // Hủy fetch cũ khi chuyển phim nhanh

  useEffect(() => {
    if (franchise && franchise.length > 0 && !activeMovie) {
      setActiveMovie(franchise[0]);
    }
  }, [franchise, activeMovie]);

  useEffect(() => {
    if (!activeMovie) return;

    // Huỷ fetch đang chạy nếu người dùng chuyển phim nhanh
    const abortController = new AbortController();
    fetchRef.current = abortController;

    // Crossfade background: mờ → đổi ảnh → hiện
    setBgVisible(false);
    const bgTimer = setTimeout(() => {
      setBgSrc(imgUrl(activeMovie.poster_url || activeMovie.thumb_url));
      setBgVisible(true);
    }, 250);

    movieService.getMovieDetail(activeMovie.slug)
      .then((r) => {
        if (abortController.signal.aborted) return;
        const details = r?.movie ? { ...r.movie, episodes: r.episodes } : (r?.data?.item || activeMovie);
        setActiveDetails(details);
        setContentKey(k => k + 1); // trigger re-animation
      })
      .catch(() => {
        if (!abortController.signal.aborted) {
          setActiveDetails(activeMovie);
          setContentKey(k => k + 1);
        }
      });

    return () => {
      abortController.abort();
      clearTimeout(bgTimer);
    };
  }, [activeMovie]);

  if (!franchise || franchise.length === 0) return null;
  const movie = activeDetails || activeMovie || franchise[0];

  return (
    <div className="franchise-section">
      <div className="franchise-section__inner">
        <h3 className="franchise-section__heading">
          {t.franchise?.title || 'Phim cùng bộ'}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </h3>
        <div className="franchise-section__container">
          {/* Background crossfade */}
          <div className="franchise-section__bg">
            <ImageWithFallback
              key={bgSrc || movie.poster_url || movie.thumb_url}
              src={bgSrc || imgUrl(movie.poster_url || movie.thumb_url)}
              alt="bg"
              className={bgVisible ? 'visible' : ''}
              wrapperClassName="franchise-section__bg-wrap"
            />
            <div className="franchise-section__overlay"></div>
          </div>

          <div className="franchise-section__content">
            {/* Left Info – re-animate khi đổi phim bằng contentKey */}
            <div className="franchise-section__info" key={contentKey}>
              <h4 className="franchise-section__title">{movie.name}</h4>
              <p className="franchise-section__origin">{movie.origin_name}</p>

              <div className="franchise-section__badges">
                {movie.year && (
                  <span className="fc-badge fc-badge--year">{movie.year}</span>
                )}
                {movie.episode_current && (
                  <span className="fc-badge fc-badge--ep">{movie.episode_current}</span>
                )}
                {movie.quality && (
                  <span className="fc-badge fc-badge--quality">{movie.quality}</span>
                )}
              </div>

              <p className="franchise-section__desc">
                {movie.content
                  ? movie.content.replace(/<[^>]+>/g, "").slice(0, 200) + "..."
                  : t.franchise?.followSeries || "Theo dõi phần tiếp theo hoặc các bộ phim cùng series..."}
              </p>

              <button
                className="franchise-section__play"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  navigate(`${getPath('movie')}/${movie.slug}`);
                }}
                title={t.movieDetail.watchMovie}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t.myList.watchNow}
              </button>
            </div>

            {/* Right List */}
            <div className="franchise-section__list-wrapper">
              <div className="franchise-section__list">
                {franchise.map((m) => {
                  const isActive = m.slug === (activeMovie?.slug || franchise[0]?.slug);
                  return (
                    <div
                      key={m._id}
                      role="button"
                      tabIndex={0}
                      className={`fs-card ${isActive ? "active" : ""}`}
                      onMouseEnter={() => {
                        if (window.matchMedia("(hover: hover)").matches && !isActive) {
                          setActiveMovie(m);
                        }
                      }}
                      onClick={() => {
                        if (isActive) {
                          window.scrollTo({ top: 0, behavior: "smooth" });
                          navigate(`${getPath('movie')}/${m.slug}`);
                        } else {
                          setActiveMovie(m);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (isActive) {
                            window.scrollTo({ top: 0, behavior: "smooth" });
                            navigate(`${getPath('movie')}/${m.slug}`);
                          } else {
                            setActiveMovie(m);
                          }
                        }
                      }}
                    >
                      <ImageWithFallback 
                        src={imgUrl(m.thumb_url)} 
                        alt={m.name} 
                        className="fs-card__img"
                      />
                      <div className="fs-card__overlay">
                        <p>{m.name}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
