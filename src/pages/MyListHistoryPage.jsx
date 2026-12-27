import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { movieApi } from "@/services/movieApi";
import movieService, { imgUrl, getEffectiveServer } from "@/services/movieService";
import Pagination from "@/components/Pagination/Pagination";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import ImageWithFallback from "@/components/ImageWithFallback/ImageWithFallback";
import { getPath, getT } from "@/utils/lang";
import "./MyListHistoryPage.css";

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
  </svg>
);

const HistoryIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
    <path d="M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
  </svg>
);

const SavedIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
    <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z" />
  </svg>
);

// Detect page size based on window width
const getPageSize = () => (window.innerWidth <= 768 ? 16 : 24);

const formatSlugToTitle = (slug = "") =>
  String(slug)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const SOURCE_LABELS = {
  kkphim: "KKPhim",
  ophim: "OPhim",
};

const FilmFallbackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" width="38" height="38">
    <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
    <line x1="7" y1="2" x2="7" y2="22" />
    <line x1="17" y1="2" x2="17" y2="22" />
    <line x1="2" y1="12" x2="22" y2="12" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="24" height="24">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

export default function MyListHistoryPage() {
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSource, setActiveSource] = useState(() => getEffectiveServer());
  const otherSource = activeSource === "kkphim" ? "ophim" : "kkphim";

  const rawTab = searchParams.get("tab");
  const activeTab = rawTab === "saved" ? "saved" : "history";

  const rawSource = searchParams.get("source");
  const targetSource =
    rawSource === "kkphim" || rawSource === "ophim"
      ? rawSource
      : rawSource === "other"
        ? otherSource
        : activeSource;
  const sourceFilter = targetSource === activeSource ? "current" : "other";

  const [loading, setLoading] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [savedPage, setSavedPage] = useState(1);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [savedTotal, setSavedTotal] = useState(0);
  const [confirmType, setConfirmType] = useState(null);
  const [pageSize, setPageSize] = useState(getPageSize());
  const { isAuthenticated, selectedProfile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const t = getT();

  useEffect(() => {
    const onServerChanged = () => {
      setActiveSource(getEffectiveServer());
    };
    window.addEventListener("gp_server_changed", onServerChanged);
    return () => window.removeEventListener("gp_server_changed", onServerChanged);
  }, []);

  useEffect(() => {
    if (rawTab !== activeTab || rawSource !== targetSource) {
      const next = new URLSearchParams(searchParams);
      next.set("tab", activeTab);
      next.set("source", targetSource);
      setSearchParams(next, { replace: true });
    }
  }, [rawTab, activeTab, rawSource, targetSource, searchParams, setSearchParams]);

  useEffect(() => {
    const title = activeTab === 'history' ? t.myList.history : t.myList.saved;
    document.title = `${title} - GienPhim`;
  }, [activeTab, t.myList]);

  // Update pageSize on resize
  useEffect(() => {
    const onResize = () => setPageSize(getPageSize());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      navigate(getPath("login"));
      return;
    }
    if (!selectedProfile) {
      navigate(getPath("profiles"));
      return;
    }
  }, [isAuthenticated, selectedProfile, authLoading, navigate]);

  const handleTabChange = (tab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    next.set("source", targetSource);
    setSearchParams(next);
  };

  const handleSourceChange = (nextSource) => {
    if (nextSource === targetSource) return;
    const next = new URLSearchParams(searchParams);
    next.set("tab", activeTab);
    next.set("source", nextSource);
    setSearchParams(next);
  };

  const historyReqIdRef = useRef(0);
  const savedReqIdRef = useRef(0);

  const fetchHistory = React.useCallback(async (page = 1) => {
    const reqId = ++historyReqIdRef.current;
    setLoading(true);
    try {
      const res = await movieApi.getHistory(page, pageSize, targetSource);
      if (reqId !== historyReqIdRef.current) return;
      if (res.data.success) {
        setHistory(res.data.data);
        setHistoryTotal(res.data.pagination?.total || 0);
        setHistoryPage(page);
      }
    } catch (err) {
      if (reqId !== historyReqIdRef.current) return;
      console.error(err);
    } finally {
      if (reqId === historyReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [pageSize, targetSource]);

  const fetchSaved = React.useCallback(async (page = 1) => {
    const reqId = ++savedReqIdRef.current;
    setLoading(true);
    try {
      const res = await movieApi.getFavorites(page, pageSize, targetSource);
      if (reqId !== savedReqIdRef.current) return;
      if (res.data.success) {
        setSaved(res.data.data);
        setSavedTotal(res.data.pagination?.total || 0);
        setSavedPage(page);
      }
    } catch (err) {
      if (reqId !== savedReqIdRef.current) return;
      console.error(err);
    } finally {
      if (reqId === savedReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [pageSize, targetSource]);

  const [movieDetails, setMovieDetails] = useState({});
  const [failedSlugs, setFailedSlugs] = useState({});
  const fetchedSlugs = useRef(new Set());

  useEffect(() => {
    if (authLoading || !selectedProfile) return;
    historyReqIdRef.current += 1;
    savedReqIdRef.current += 1;
    fetchedSlugs.current.clear();
    setHistory([]);
    setSaved([]);
    setMovieDetails({});
    setFailedSlugs({});
    if (activeTab === "history") fetchHistory(1);
    else fetchSaved(1);

    const handleServerChanged = () => {
      historyReqIdRef.current += 1;
      savedReqIdRef.current += 1;
      fetchedSlugs.current.clear();
      setHistory([]);
      setSaved([]);
      setMovieDetails({});
      setFailedSlugs({});
      if (activeTab === "history") fetchHistory(1);
      else fetchSaved(1);
    };

    window.addEventListener("gp_server_changed", handleServerChanged);
    return () => {
      historyReqIdRef.current += 1;
      savedReqIdRef.current += 1;
      window.removeEventListener("gp_server_changed", handleServerChanged);
    };
  }, [activeTab, targetSource, selectedProfile, authLoading, pageSize, fetchHistory, fetchSaved]);

  // Scroll to top whenever page number changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [historyPage, savedPage]);

  const handleRemoveHistory = async (historyId) => {
    try {
      await movieApi.removeHistory(historyId);
      setHistory((prev) => prev.filter((h) => h.historyId !== historyId && h.id !== historyId));
    } catch (err) {
      console.error(err);
    }
  };

  const executeClearAllHistory = async () => {
    try {
      await movieApi.clearAllHistory(targetSource);
      setHistory([]);
      setHistoryTotal(0);
      setConfirmType(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveSaved = async (favoriteId) => {
    try {
      await movieApi.removeFavorite(favoriteId);
      setSaved((prev) => prev.filter((s) => s.favoriteId !== favoriteId && s.id !== favoriteId));
    } catch (err) {
      console.error(err);
    }
  };

  const executeClearAllSaved = async () => {
    try {
      const ids = saved.map((s) => s.favoriteId || s.id);
      if (ids.length > 0) await movieApi.removeFavorites(ids);
      setSaved([]);
      setSavedTotal(0);
      setConfirmType(null);
    } catch (err) {
      console.error(err);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatTimePos = (seconds) => {
    if (!seconds || seconds <= 0) return null;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0)
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const currentItems = activeTab === "history" ? history : saved;
  const currentTotal = activeTab === "history" ? historyTotal : savedTotal;

  const getItemKey = (item) => `${item?.source || targetSource}:${item?.slug || ""}`;

  // Fetch movie details to get total episodes (concurrency-limited to max 4)
  useEffect(() => {
    if (!currentItems || currentItems.length === 0) return;
    let cancelled = false;
    const pendingKeys = new Set();
    const slugsSet = fetchedSlugs.current;

    const queue = [];
    currentItems.forEach((item) => {
      const cacheKey = getItemKey(item);
      if (item.slug && !slugsSet.has(cacheKey)) {
        slugsSet.add(cacheKey);
        pendingKeys.add(cacheKey);
        queue.push({ item, cacheKey });
      }
    });

    if (queue.length === 0) return;

    const CONCURRENCY = 4;
    let cursor = 0;

    const runWorker = async () => {
      while (cursor < queue.length && !cancelled) {
        const { item, cacheKey } = queue[cursor++];
        try {
          const res = await movieService.getMovieDetailBySource(item.slug, item.source || targetSource);
          pendingKeys.delete(cacheKey);
          if (cancelled) return;
          const detail = res?.movie ? { ...res.movie, episodes: res.episodes } : (res?.data?.item || res);
          if (detail) {
            setMovieDetails(prev => ({ ...prev, [cacheKey]: detail }));
          } else {
            setFailedSlugs(prev => ({ ...prev, [cacheKey]: true }));
          }
        } catch (err) {
          pendingKeys.delete(cacheKey);
          if (cancelled) return;
          console.error("Failed to fetch detail for", item.slug, err);
          setFailedSlugs(prev => ({ ...prev, [cacheKey]: true }));
        }
      }
    };

    const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, () => runWorker());
    Promise.all(workers);

    return () => {
      cancelled = true;
      pendingKeys.forEach(k => slugsSet.delete(k));
    };
  }, [currentItems, targetSource]);

  const getEpisodeDisplay = (item) => {
    const detail = movieDetails[getItemKey(item)];
    
    if (activeTab === "history") {
       if (!detail || !detail.episodes || detail.episodes.length === 0) {
           return item.episode?.name ? t.myList.episode(item.episode.name) : null;
       }
       const serverIndex = item.episode?.server ?? 0;
       const serverData = detail.episodes[serverIndex]?.server_data || detail.episodes[0]?.server_data || [];
       const total = serverData.length;
       const lastEpName = total > 0 ? (serverData[total - 1]?.name || total) : "?";
       return `${t.myList.episode(item.episode?.name || "?")} / ${lastEpName}`;
    } else {
       if (!detail || !detail.episodes || detail.episodes.length === 0) {
           return null;
       }
       let maxServerData = [];
       detail.episodes.forEach(ep => {
           if (ep.server_data && ep.server_data.length > maxServerData.length) {
               maxServerData = ep.server_data;
           }
       });
       const total = maxServerData.length;
       if (total === 0) return null;
       const lastEpName = maxServerData[total - 1]?.name || total;
       return t.myList.episode(lastEpName);
    }
  };

  const getProgress = (item) => {
    if (activeTab !== "history" || !item.episode) return 0;
    const detail = movieDetails[getItemKey(item)];
    if (!detail || !detail.episodes || detail.episodes.length === 0) {
        return 40; // Default fallback if not loaded
    }
    
    const serverIndex = item.episode?.server ?? 0;
    const serverData = detail.episodes[serverIndex]?.server_data || detail.episodes[0]?.server_data || [];
    if (serverData.length === 0) return 0;
    
    const currentEpIndex = serverData.findIndex(ep => ep.slug === String(item.episode?.slug) || ep.name === String(item.episode?.name));
    if (currentEpIndex === -1) {
       // fallback, try parse int
       const parsedCur = parseInt(item.episode?.name);
       const total = serverData.length;
       if (!isNaN(parsedCur) && total > 0) {
           return Math.min(100, Math.max(0, (parsedCur / total) * 100));
       }
       return 0; // Can't determine progress
    }
    
    // progress based on current index out of total
    return Math.round(((currentEpIndex + 1) / serverData.length) * 100);
  };

  return (
    <div className="mylist-page">
      {/* ── HERO / HEADER ── */}
      <div className="mylist-hero">
        <div className="mylist-hero__content">
          <h1 className="mylist-hero__title">
            {activeTab === "history" ? t.myList.history : t.myList.saved}
          </h1>
          {currentTotal > 0 && (
            <span className="mylist-hero__count">
              {t.myList.films(currentTotal)}
            </span>
          )}
        </div>

        <div className="mylist-controls">
          <div className="mylist-source-tabs" role="group" aria-label="Movie source">
            <button
              type="button"
              className={`mylist-source-tab ${sourceFilter === "current" ? "active" : ""}`}
              onClick={() => handleSourceChange(activeSource)}
            >
              <span>{SOURCE_LABELS[activeSource] || activeSource}</span>
              <span className="mylist-source-tab__tag">{t.myList.currentSource || "Hiện tại"}</span>
            </button>
            <button
              type="button"
              className={`mylist-source-tab ${sourceFilter === "other" ? "active" : ""}`}
              onClick={() => handleSourceChange(otherSource)}
            >
              <span>{SOURCE_LABELS[otherSource] || otherSource}</span>
              <span className="mylist-source-tab__tag">{t.myList.otherSource || "Nguồn khác"}</span>
            </button>
          </div>

          <div className="mylist-tabs">
            <button
              className={`mylist-tab ${activeTab === "history" ? "active" : ""}`}
              onClick={() => handleTabChange("history")}
            >
              <HistoryIcon />
              <span>{t.myList.history}</span>
            </button>
            <button
              className={`mylist-tab ${activeTab === "saved" ? "active" : ""}`}
              onClick={() => handleTabChange("saved")}
            >
              <SavedIcon />
              <span>{t.myList.saved}</span>
            </button>
          </div>

          {currentItems.length > 0 && (
            <button
              className="mylist-clear-btn"
              onClick={() => setConfirmType(activeTab)}
            >
              <TrashIcon />
              <span>{t.myList.clearAll}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="mylist-content">
        {loading && currentItems.length === 0 ? (
          <div className="mylist-skeleton-grid">
            {Array.from({ length: pageSize }).map((_, i) => (
              <div key={i} className="mylist-skeleton" />
            ))}
          </div>
        ) : currentItems.length === 0 ? (
          <div className="mylist-empty">
            <div className="mylist-empty__icon">
              {activeTab === "history" ? <HistoryIcon /> : <SavedIcon />}
            </div>
            <p className="mylist-empty__title">
              {activeTab === "history"
                ? t.myList.emptyHistory
                : t.myList.emptySaved}
            </p>
            <p className="mylist-empty__sub">
              {activeTab === "history"
                ? t.myList.emptyHistorySub
                : t.myList.emptySavedSub}
            </p>
            <Link to={getPath("home")} className="mylist-browse-btn">
              {t.myList.explore}
            </Link>
          </div>
        ) : (
          <>
            <div className="mylist-grid">
              {currentItems.map((item) => {
                const itemKey = getItemKey(item);
                const detail = movieDetails[itemKey];
                const isUnavailable = Boolean(failedSlugs[itemKey]) && !detail;
                const isOtherSource = sourceFilter === "other";
                const displayName = detail?.name || item.name || formatSlugToTitle(item.slug);
                const searchKeyword = detail?.name || item.name || item.slug.replace(/-/g, " ");
                const searchHref = `${getPath("search")}?keyword=${encodeURIComponent(searchKeyword)}`;
                const rawSrc = detail?.poster_url || detail?.thumb_url || item.poster_url || item.thumb_url;
                const resolvedImg = rawSrc ? imgUrl(rawSrc) : "";
                const itemSource = item.source || detail?.provider || targetSource;
                const parsedEpServer = Number(item.episode?.server);
                const itemServer = Number.isInteger(parsedEpServer) && parsedEpServer >= 0 ? parsedEpServer : 0;
                const fallbackEpSlug =
                  detail?.episodes?.[itemServer]?.server_data?.[0]?.slug ||
                  detail?.episodes?.[0]?.server_data?.[0]?.slug ||
                  "1";
                const itemEpSlug = item.episode?.slug || fallbackEpSlug;
                const watchParams = new URLSearchParams();
                watchParams.set("ep", String(itemEpSlug));
                watchParams.set("server", String(itemServer));
                if (itemSource) watchParams.set("source", itemSource);
                const watchHref = `${getPath("watch")}/${item.slug}?${watchParams.toString()}`;

                return (
                <div key={item.historyId || item.favoriteId || item.id} className="mylist-card">
                  <div
                    className="mylist-card__poster"
                    onClick={() => {
                      if (isOtherSource) {
                        navigate(searchHref);
                        return;
                      }
                      if (window.innerWidth <= 768) {
                        const path =
                          activeTab === "history"
                            ? watchHref
                            : `${getPath("movie")}/${item.slug}`;
                        navigate(path);
                      }
                    }}
                  >
                    {resolvedImg ? (
                      <ImageWithFallback
                        src={resolvedImg}
                        alt={displayName}
                        wrapperClassName="mylist-card__img-wrap"
                        className="mylist-card__img"
                      />
                    ) : isUnavailable ? (
                      <div className="mylist-card__fallback-poster">
                        <FilmFallbackIcon />
                        <span>{t.myList.sourceUnavailable || "Nguồn cũ không khả dụng"}</span>
                      </div>
                    ) : (
                      <div className="mylist-card__img-wrap skeleton" />
                    )}

                    {/* Source badge when viewing other/unavailable source */}
                    {isOtherSource && item.source && (
                      <span className="mylist-card__source-badge">
                        {SOURCE_LABELS[item.source] || item.source}
                      </span>
                    )}

                    {/* Quality/HD badge – top left corner */}
                    {(detail?.quality || item.quality) && (
                      <span className="mylist-card__quality-badge">
                        {detail?.quality || item.quality}
                      </span>
                    )}

                    {/* Bottom gradient for legibility */}
                    <div className="mylist-card__gradient" />

                    {/* Progress bar for history */}
                    {activeTab === "history" && item.episode && (
                      <div className="mylist-card__progress-bar">
                        <div
                          className="mylist-card__progress-fill"
                          style={{ width: `${getProgress(item)}%` }}
                        />
                      </div>
                    )}

                    {/* Hover overlay */}
                    <div className="mylist-card__hover-overlay">
                      <button
                        className="mylist-card__delete"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          activeTab === "history"
                            ? handleRemoveHistory(item.historyId || item.id)
                            : handleRemoveSaved(item.favoriteId || item.id);
                        }}
                        title={t.common.delete}
                      >
                        <TrashIcon />
                      </button>

                      <Link
                        to={
                          isOtherSource
                            ? searchHref
                            : activeTab === "history"
                              ? watchHref
                              : `${getPath("movie")}/${item.slug}`
                        }
                        className="mylist-card__play"
                        title={isOtherSource ? (t.myList.findOnCurrentServer || "Tìm trên nguồn hiện tại") : undefined}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isOtherSource ? <SearchIcon /> : <PlayIcon />}
                      </Link>
                    </div>

                    {/* Always-visible bottom info */}
                    <div className="mylist-card__info">
                      {/* Lang badge in info row */}
                      {(detail?.lang || item.lang) && (
                        <div className="mylist-card__badges">
                          <span className="mylist-badge mylist-badge--lang">
                            {detail?.lang || item.lang}
                          </span>
                        </div>
                      )}
                      <Link
                        to={isOtherSource ? searchHref : `${getPath("movie")}/${item.slug}`}
                        className="mylist-card__title"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {displayName}
                      </Link>
                      {activeTab === "history" && item.episode && (
                        <div className="mylist-card__meta">
                          <span className="mylist-card__ep">
                            {getEpisodeDisplay(item)}
                          </span>
                          {item.timePos > 0 && (
                            <span className="mylist-card__timepos">
                              ⏱ {formatTimePos(item.timePos)}
                            </span>
                          )}
                          {item.updatedAt && (
                            <span className="mylist-card__date">
                              {formatDate(item.updatedAt)}
                            </span>
                          )}
                        </div>
                      )}
                      {activeTab === "saved" && getEpisodeDisplay(item) && (
                        <div className="mylist-card__meta">
                          <span className="mylist-card__ep">
                            {getEpisodeDisplay(item)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>

            <Pagination
              currentPage={activeTab === "history" ? historyPage : savedPage}
              totalPages={Math.ceil(currentTotal / pageSize)}
              onPageChange={(p) => {
                if (activeTab === "history") fetchHistory(p);
                else fetchSaved(p);
              }}
            />
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmType !== null}
        onClose={() => setConfirmType(null)}
        title={t.myList.confirmClearTitle}
        description={
          confirmType === "history"
            ? t.myList.confirmClearHistory
            : t.myList.confirmClearSaved
        }
        confirmText={t.myList.clearAll}
        cancelText={t.common.cancel}
        onConfirm={
          confirmType === "history"
            ? executeClearAllHistory
            : executeClearAllSaved
        }
        showCloseButton={true}
      />
    </div>
  );
}
