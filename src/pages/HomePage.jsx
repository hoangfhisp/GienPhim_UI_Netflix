import { useState, useEffect, useRef, useCallback } from "react";
import HeroBanner from "@/components/HeroBanner/HeroBanner";
import MovieRow from "@/components/MovieRow/MovieRow";
import CategoryCards from "@/components/CategoryCards/CategoryCards";
import SpotlightSection from "@/components/SpotlightSection/SpotlightSection";
import SideLabelRow from "@/components/SideLabelRow/SideLabelRow";
import movieService, { parseItems } from "@/services/movieService";
import { useLang, getPath } from "@/utils/lang";
import { useIsMobile } from "@/hooks/useIsMobile";

export default function HomePage() {
  const { t } = useLang();
  const isMobile = useIsMobile();
  const [heroMovies, setHeroMovies] = useState([]);
  const [newMovies, setNewMovies] = useState([]);
  const [seriesMovies, setSeriesMovies] = useState([]);
  const [singleMovies, setSingleMovies] = useState([]);
  const [koreanMovies, setKoreanMovies] = useState([]);
  const [chineseMovies, setChineseMovies] = useState([]);
  const [westernMovies, setWesternMovies] = useState([]);
  const [japanMovies, setJapanMovies] = useState([]);
  const [vietnamMovies, setVietnamMovies] = useState([]);
  const [theaterMovies, setTheaterMovies] = useState([]);

  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [dubbedMovies, setDubbedMovies] = useState([]);
  const [vietsubMovies, setVietsubMovies] = useState([]);
  const [lowerVisible, setLowerVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  const lowerSentinelRef = useRef(null);

  const [loading, setLoading] = useState({
    hero: true,
    new: true,
    series: true,
    single: true,
    korean: true,
    chinese: true,
    western: true,
    japan: true,
    vietnam: true,
    theater: true,
    upcoming: true,
    dubbed: true,
    vietsub: true,
  });

  const done = useCallback((key) => setLoading((p) => ({ ...p, [key]: false })), []);

  // Above-the-fold sections: fetch immediately on mount
  useEffect(() => {
    let cancelled = false;
    document.title = `${t.header?.home || 'Trang Chủ'} - GienPhim`;

    /* Hero */
    movieService.getHome()
      .then((r) => { if (!cancelled) setHeroMovies(parseItems(r).filter((m) => m.thumb_url || m.poster_url)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("hero"); });

    /* Phim bộ */
    movieService.getSeriesMovies({ page: 1 })
      .then((r) => { if (!cancelled) setSeriesMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("series"); });

    /* Phim lẻ */
    movieService.getSingleMovies({ page: 1 })
      .then((r) => { if (!cancelled) setSingleMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("single"); });

    /* Phim chiếu rạp */
    const theaterLimit = isMobile ? 8 : 24;
    movieService.getTheaterMovies({ page: 1, limit: theaterLimit })
      .then((r) => { if (!cancelled) setTheaterMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("theater"); });

    /* Sắp chiếu */
    movieService.getUpcomingMovies({ page: 1 })
      .then((r) => { if (!cancelled) setUpcomingMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("upcoming"); });

    return () => { cancelled = true; };
  }, [done, isMobile, t.header?.home]);

  // Observe sentinel to lazy-load below-the-fold rows
  useEffect(() => {
    if (lowerVisible) return;
    const el = lowerSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLowerVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLowerVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [lowerVisible]);

  // Below-the-fold sections: fetch only after sentinel approaches viewport
  useEffect(() => {
    if (!lowerVisible) return;
    let cancelled = false;

    /* Phim mới cập nhật */
    movieService.getNewMovies({ page: 1 })
      .then((r) => { if (!cancelled) setNewMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("new"); });

    /* Lồng tiếng */
    movieService.getDubbedMovies({ page: 1 })
      .then((r) => { if (!cancelled) setDubbedMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("dubbed"); });

    /* Vietsub */
    movieService.getVietsubMovies({ page: 1 })
      .then((r) => { if (!cancelled) setVietsubMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("vietsub"); });

    /* Hàn Quốc */
    movieService.getKoreanMovies({ page: 1 })
      .then((r) => { if (!cancelled) setKoreanMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("korean"); });

    /* Trung Quốc */
    movieService.getChineseMovies({ page: 1 })
      .then((r) => { if (!cancelled) setChineseMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("chinese"); });

    /* Âu Mỹ */
    movieService.getWesternMovies({ page: 1 })
      .then((r) => { if (!cancelled) setWesternMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("western"); });

    /* Nhật Bản */
    movieService.getJapanMovies({ page: 1 })
      .then((r) => { if (!cancelled) setJapanMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("japan"); });

    /* Việt Nam */
    movieService.getVietnamMovies({ page: 1 })
      .then((r) => { if (!cancelled) setVietnamMovies(parseItems(r)); })
      .catch(() => {})
      .finally(() => { if (!cancelled) done("vietnam"); });

    return () => { cancelled = true; };
  }, [lowerVisible, done]);

  return (
    <div style={{ background: "var(--bg-dark)", minHeight: "100vh" }}>
      {/* 1. HERO BANNER */}
      <HeroBanner movies={heroMovies} loading={loading.hero} />

      {/* 2. THỂ LOẠI */}
      <CategoryCards title={t.sections.whatAreYouInterestedIn} limit={8} />

      {/* 3. SPOTLIGHT – Phim chiếu rạp */}
      <SpotlightSection
        title={t.sections.newInTheaters}
        items={theaterMovies}
        loading={loading.theater}
        seeAllLink={`${getPath('list')}/phim-chieu-rap`}
      />

      {/* Phim Sắp Chiếu */}
      <MovieRow
        title={t.sections.upcomingMovies}
        items={upcomingMovies}
        loading={loading.upcoming}
        seeAllLink={`${getPath('list')}/phim-sap-chieu`}
      />

      {/* 4. TOP PHIM BỘ */}
      <MovieRow
        title={t.sections.topSeries}
        items={seriesMovies}
        loading={loading.series}
        seeAllLink={`${getPath('list')}/phim-bo`}
        ranked
      />

      {/* 5. TOP PHIM LẺ */}
      <MovieRow
        title={t.sections.topMovies}
        items={singleMovies}
        loading={loading.single}
        seeAllLink={`${getPath('list')}/phim-le`}
        ranked
      />

      <div ref={lowerSentinelRef} />

      {/* Phim Vietsub */}
      <SideLabelRow
        title={t.sections.vietsubCollection}
        items={vietsubMovies}
        loading={loading.vietsub}
        seeAllLink={`${getPath('list')}/phim-vietsub`}
      />

      {/* Phim Lồng Tiếng */}
      <SideLabelRow
        title={t.sections.dubbedMovies}
        items={dubbedMovies}
        loading={loading.dubbed}
        seeAllLink={`${getPath('list')}/phim-long-tieng`}
      />

      {/* 6. ĐIỆN ẢNH HÀN QUỐC */}
      <SideLabelRow
        title={t.sections.koreanCinema}
        items={koreanMovies}
        loading={loading.korean}
        seeAllLink={`${getPath('country')}/han-quoc`}
      />

      {/* 7. ĐIỆN ẢNH TRUNG QUỐC */}
      <SideLabelRow
        title={t.sections.chineseCinema}
        items={chineseMovies}
        loading={loading.chinese}
        seeAllLink={`${getPath('country')}/trung-quoc`}
      />

      {/* 8. ĐIỆN ẢNH ÂU MỸ */}
      <SideLabelRow
        title={t.sections.westernCinema}
        items={westernMovies}
        loading={loading.western}
        seeAllLink={`${getPath('country')}/au-my`}
      />

      {/* 9. PHIM VIỆT NAM */}
      <SideLabelRow
        title={t.sections.vietnameseMovies}
        items={vietnamMovies}
        loading={loading.vietnam}
        seeAllLink={getPath('countryVietnam')}
      />

      {/* 10. ĐIỆN ẢNH NHẬT BẢN */}
      <SideLabelRow
        title={t.sections.japaneseCinema}
        items={japanMovies}
        loading={loading.japan}
        seeAllLink={`${getPath('country')}/nhat-ban`}
      />

      {/* 11. PHIM MỚI CẬP NHẬT */}
      <MovieRow
        title={t.sections.recentlyUpdated}
        items={newMovies}
        loading={loading.new}
        seeAllLink={`${getPath('list')}/phim-moi`}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
