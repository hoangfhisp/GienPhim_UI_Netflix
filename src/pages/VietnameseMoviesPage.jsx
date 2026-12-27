import { useState, useEffect } from 'react';
import HeroBanner       from '@/components/HeroBanner/HeroBanner';
import SpotlightSection from '@/components/SpotlightSection/SpotlightSection';
import SideLabelRow     from '@/components/SideLabelRow/SideLabelRow';
import MovieRow         from '@/components/MovieRow/MovieRow';
import movieService, { parseItems } from '@/services/movieService';
import { useLang, getPath } from '@/utils/lang';
import { buildSectionState } from '@/utils/sectionUtils';

export default function VietnameseMoviesPage() {
  const { t } = useLang();
  const [hero, setHero] = useState([]);
  const [phimMoi, setPhimMoi] = useState([]);
  const [chieuRap, setChieuRap] = useState([]);
  const [phimLe, setPhimLe] = useState([]);
  const [phimBo, setPhimBo] = useState([]);
  const [tinhCam, setTinhCam] = useState([]);
  const [giaDinh, setGiaDinh] = useState([]);

  const [loading, setLoading] = useState({
    hero: true, phimMoi: true, chieuRap: true, phimLe: true, phimBo: true,
    tinhCam: true, giaDinh: true,
  });
  const done = (k) => setLoading(p => ({ ...p, [k]: false }));

  useEffect(() => {
    document.title = `${t.header.vietnamese || 'Phim Việt Nam'} - GienPhim`;

    // Top Phim Việt Nam + Hero
    movieService.getVietnamMovies({ page: 1 })
      .then(r => {
        const items = parseItems(r);
        setHero(items.filter(m => m.thumb_url || m.poster_url).slice(0, 8));
        setPhimMoi(items);
      })
      .catch(() => {})
      .finally(() => { done('hero'); done('phimMoi'); });

    // Phim Chiếu Rạp Việt Nam
    movieService.getVietnamTheaterMovies({ page: 1 })
      .then(r => setChieuRap(buildSectionState(r, 'vietnameseTheatrical', t)))
      .catch(() => {})
      .finally(() => done('chieuRap'));

    // Phim Lẻ Việt Nam
    movieService.getVietnamSingleMovies({ page: 1 })
      .then(r => setPhimLe(buildSectionState(r, 'vietnameseSingleMovies', t)))
      .catch(() => {})
      .finally(() => done('phimLe'));

    // Phim Bộ Việt Nam
    movieService.getVietnamSeriesMovies({ page: 1 })
      .then(r => setPhimBo(buildSectionState(r, 'vietnameseSeries', t)))
      .catch(() => {})
      .finally(() => done('phimBo'));

    // Phim Tình Cảm Việt Nam
    movieService.getVietnamRomanceMovies({ page: 1 })
      .then(r => setTinhCam(buildSectionState(r, 'romanceCollection', t)))
      .catch(() => {})
      .finally(() => done('tinhCam'));

    // Phim Gia Đình Việt Nam
    movieService.getVietnamFamilyMovies({ page: 1 })
      .then(r => setGiaDinh(buildSectionState(r, 'familyCollection', t)))
      .catch(() => {})
      .finally(() => done('giaDinh'));
  }, [t]);

  return (
    <div style={{ background: 'var(--bg-dark)', minHeight: '100vh' }}>
      <HeroBanner movies={hero} loading={loading.hero} />

      <SpotlightSection
        title={chieuRap.title || t.sections.vietnameseTheatrical}
        items={chieuRap.items || []}
        loading={loading.chieuRap}
        seeAllLink={chieuRap.seeAllLink}
      />

      <MovieRow
        title={t.sections.topVietnameseMovies}
        items={phimMoi}
        loading={loading.phimMoi}
        seeAllLink={`${getPath('country')}/viet-nam`}
        ranked
      />

      <SideLabelRow
        title={phimLe.title || t.sections.vietnameseSingleMovies}
        items={phimLe.items || []}
        loading={loading.phimLe}
        seeAllLink={phimLe.seeAllLink}
      />

      <SideLabelRow
        title={phimBo.title || t.sections.vietnameseSeries}
        items={phimBo.items || []}
        loading={loading.phimBo}
        seeAllLink={phimBo.seeAllLink}
      />

      <SideLabelRow
        title={tinhCam.title || t.sections.romanceCollection}
        items={tinhCam.items || []}
        loading={loading.tinhCam}
        seeAllLink={tinhCam.seeAllLink}
      />

      <SideLabelRow
        title={giaDinh.title || t.sections.familyCollection}
        items={giaDinh.items || []}
        loading={loading.giaDinh}
        seeAllLink={giaDinh.seeAllLink}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
