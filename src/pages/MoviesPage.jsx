import { useState, useEffect } from "react";
import HeroBanner from "@/components/HeroBanner/HeroBanner";
import MovieRow from "@/components/MovieRow/MovieRow";
import SideLabelRow from "@/components/SideLabelRow/SideLabelRow";
import SpotlightSection from "@/components/SpotlightSection/SpotlightSection";
import movieService, { parseItems } from "@/services/movieService";
import { useLang, getPath } from "@/utils/lang";
import { buildSectionState } from "@/utils/sectionUtils";

export default function MoviesPage() {
  const { t } = useLang();
  const [featured, setFeatured] = useState([]);
  const [phimLe, setPhimLe] = useState([]);
  const [le2026, setLe2026] = useState({});
  const [auMy, setAuMy] = useState({});
  const [hanQuoc, setHanQuoc] = useState({});
  const [nhatBan, setNhatBan] = useState({});

  const [loading, setLoading] = useState({
    featured: true,
    phimLe: true,
    le2026: true,
    auMy: true,
    hanQuoc: true,
    nhatBan: true,
  });
  const done = (key) => setLoading((p) => ({ ...p, [key]: false }));

  useEffect(() => {
    document.title = `${t.header.movies || 'Phim Lẻ'} - GienPhim`;

    movieService.getSingleMovies({ page: 1 })
      .then((r) => {
        const items = parseItems(r);
        setPhimLe(items);
        setFeatured(items.filter((m) => m.thumb_url || m.poster_url));
      })
      .catch(() => { })
      .finally(() => {
        done("phimLe");
        done("featured");
      });

    movieService.getMovies2026({ page: 1 })
      .then((r) => setLe2026(buildSectionState(r, 'movies2026', t)))
      .catch(() => { })
      .finally(() => done("le2026"));

    movieService.getWesternSingleMovies({ page: 1 })
      .then((r) => setAuMy(buildSectionState(r, 'westernCinema', t)))
      .catch(() => { })
      .finally(() => done("auMy"));

    movieService.getKoreanSingleMovies({ page: 1 })
      .then((r) => setHanQuoc(buildSectionState(r, 'koreanCinema', t)))
      .catch(() => { })
      .finally(() => done("hanQuoc"));

    movieService.getJapaneseSingleMovies({ page: 1 })
      .then((r) => setNhatBan(buildSectionState(r, 'japaneseCinema', t)))
      .catch(() => { })
      .finally(() => done("nhatBan"));
  }, [t]);

  return (
    <div style={{ background: "var(--bg-dark)", minHeight: "100vh" }}>
      <HeroBanner movies={featured} loading={loading.featured} />

      <SpotlightSection
        title={le2026.title || t.sections.movies2026}
        items={le2026.items || []}
        loading={loading.le2026}
        seeAllLink={le2026.seeAllLink}
      />

      <MovieRow
        title={t.sections.topMovies}
        items={phimLe}
        loading={loading.phimLe}
        seeAllLink={`${getPath('list')}/phim-le`}
        ranked
      />

      <SideLabelRow
        title={auMy.title || t.sections.westernCinema}
        items={auMy.items || []}
        loading={loading.auMy}
        seeAllLink={auMy.seeAllLink}
      />

      <SideLabelRow
        title={hanQuoc.title || t.sections.koreanCinema}
        items={hanQuoc.items || []}
        loading={loading.hanQuoc}
        seeAllLink={hanQuoc.seeAllLink}
      />

      <SideLabelRow
        title={nhatBan.title || t.sections.japaneseCinema}
        items={nhatBan.items || []}
        loading={loading.nhatBan}
        seeAllLink={nhatBan.seeAllLink}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
