import { useState, useEffect } from 'react';
import HeroBanner from '@/components/HeroBanner/HeroBanner';
import MovieRow from '@/components/MovieRow/MovieRow';
import SideLabelRow from '@/components/SideLabelRow/SideLabelRow';
import SpotlightSection from '@/components/SpotlightSection/SpotlightSection';
import movieService, { parseItems } from '@/services/movieService';
import { useLang, getPath } from '@/utils/lang';

export default function SeriesPage() {
  const { t } = useLang();
  const [featured, setFeatured] = useState([]);
  const [phimBo, setPhimBo] = useState([]);
  const [dangChieu, setDangChieu] = useState({});
  const [hoanThanh, setHoanThanh] = useState({});
  const [korean, setKorean] = useState({});
  const [chinese, setChinese] = useState({});
  const [thai, setThai] = useState({});
  const [nhatBan, setNhatBan] = useState({});

  const [loading, setLoading] = useState({
    featured: true, phimBo: true, dangChieu: true, hoanThanh: true,
    korean: true, chinese: true, thai: true, nhatBan: true,
  });
  const done = (key) => setLoading(p => ({ ...p, [key]: false }));

  const buildSectionState = (res, fallbackTitleKey) => {
    const items = parseItems(res);
    const routeType = res?.routeType || 'list';
    const seeAllLink = res?.seeAllPath ? `${getPath(routeType)}${res.seeAllPath}` : '';
    const title = (res?.titleKey && t.sections[res.titleKey]) || (fallbackTitleKey && t.sections[fallbackTitleKey]) || '';
    return { items, seeAllLink, title };
  };

  useEffect(() => {
    document.title = `${t.header.series || 'Phim Bộ'} - GienPhim`;

    movieService.getSeriesMovies({ page: 1 })
      .then(r => {
        const items = parseItems(r);
        setPhimBo(items);
        setFeatured(items.filter(m => m.thumb_url));
      })
      .catch(() => { })
      .finally(() => { done('phimBo'); done('featured'); });

    movieService.getOngoingSeries({ page: 1 })
      .then(r => setDangChieu(buildSectionState(r, 'ongoingSeries')))
      .catch(() => { })
      .finally(() => done('dangChieu'));

    movieService.getCompletedSeries({ page: 1 })
      .then(r => setHoanThanh(buildSectionState(r, 'completedSeries')))
      .catch(() => { })
      .finally(() => done('hoanThanh'));

    movieService.getKoreanSeries({ page: 1 })
      .then(r => setKorean(buildSectionState(r, 'koreanSeries')))
      .catch(() => { })
      .finally(() => done('korean'));

    movieService.getChineseSeries({ page: 1 })
      .then(r => setChinese(buildSectionState(r, 'chineseSeries')))
      .catch(() => { })
      .finally(() => done('chinese'));

    movieService.getThaiSeries({ page: 1 })
      .then(r => setThai(buildSectionState(r, 'thaiSeries')))
      .catch(() => { })
      .finally(() => done('thai'));

    movieService.getJapaneseSeries({ page: 1 })
      .then(r => setNhatBan(buildSectionState(r, 'japaneseSeries')))
      .catch(() => { })
      .finally(() => done('nhatBan'));
  }, [t.header.series]);

  return (
    <div style={{ background: 'var(--bg-dark)', minHeight: '100vh' }}>
      <HeroBanner movies={featured} loading={loading.featured} />

      <SpotlightSection
        title={dangChieu.title || t.sections.ongoingSeries}
        items={dangChieu.items || []}
        loading={loading.dangChieu}
        seeAllLink={dangChieu.seeAllLink}
      />

      <SpotlightSection
        title={hoanThanh.title || t.sections.completedSeries}
        items={hoanThanh.items || []}
        loading={loading.hoanThanh}
        seeAllLink={hoanThanh.seeAllLink}
      />

      <MovieRow
        title={t.sections.topSeries}
        items={phimBo}
        loading={loading.phimBo}
        seeAllLink={`${getPath('list')}/phim-bo`}
        ranked
      />

      <SideLabelRow
        title={korean.title || t.sections.koreanSeries}
        items={korean.items || []}
        loading={loading.korean}
        seeAllLink={korean.seeAllLink}
      />

      <SideLabelRow
        title={chinese.title || t.sections.chineseSeries}
        items={chinese.items || []}
        loading={loading.chinese}
        seeAllLink={chinese.seeAllLink}
      />

      <SideLabelRow
        title={thai.title || t.sections.thaiSeries}
        items={thai.items || []}
        loading={loading.thai}
        seeAllLink={thai.seeAllLink}
      />

      <SideLabelRow
        title={nhatBan.title || t.sections.japaneseSeries}
        items={nhatBan.items || []}
        loading={loading.nhatBan}
        seeAllLink={nhatBan.seeAllLink}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
