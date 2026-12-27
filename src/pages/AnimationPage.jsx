import { useState, useEffect } from 'react';
import HeroBanner from '@/components/HeroBanner/HeroBanner';
import SpotlightSection from '@/components/SpotlightSection/SpotlightSection';
import MovieRow from '@/components/MovieRow/MovieRow';
import SideLabelRow from '@/components/SideLabelRow/SideLabelRow';
import movieService, { parseItems } from '@/services/movieService';
import { useLang, getPath } from '@/utils/lang';
import { buildSectionState } from '@/utils/sectionUtils';

export default function AnimationPage() {
  const { t } = useLang();
  const [hero, setHero] = useState([]);
  const [hhList, setHhList] = useState([]);
  const [latestYear, setLatestYear] = useState({});
  const [action, setAction] = useState({});
  const [family, setFamily] = useState({});
  const [nhatBan, setNhatBan] = useState({});
  const [oldest, setOldest] = useState({});

  const [loading, setLoading] = useState({
    hero: true, hh: true, latestYear: true, action: true,
    family: true, nhatBan: true, oldest: true,
  });
  const done = (k) => setLoading(p => ({ ...p, [k]: false }));

  useEffect(() => {
    document.title = `${t.header.animation || 'Hoạt Hình'} - GienPhim`;

    // Top / Featured Hoạt hình
    movieService.getAnimationMovies({ page: 1 })
      .then(r => {
        const items = parseItems(r);
        setHero(items.filter(m => m.thumb_url || m.poster_url));
        setHhList(items);
      })
      .catch(() => { })
      .finally(() => { done('hero'); done('hh'); });

    // Hoạt hình năm mới nhất
    movieService.getLatestYearAnimation({ page: 1 })
      .then(r => setLatestYear(buildSectionState(r, 'latestAnimation', t)))
      .catch(() => { })
      .finally(() => done('latestYear'));

    // Hoạt hình Phiêu lưu
    movieService.getAdventureAnimation({ page: 1 })
      .then(r => setAction(buildSectionState(r, 'adventureAnimation', t)))
      .catch(() => { })
      .finally(() => done('action'));

    // Hoạt hình Gia đình
    movieService.getFamilyAnimation({ page: 1 })
      .then(r => setFamily(buildSectionState(r, 'familyAnimation', t)))
      .catch(() => { })
      .finally(() => done('family'));

    // Hoạt hình Nhật Bản
    movieService.getJapaneseAnimation({ page: 1 })
      .then(r => setNhatBan(buildSectionState(r, 'latestJapaneseAnimation', t)))
      .catch(() => { })
      .finally(() => done('nhatBan'));

    // Hoạt hình cũ nhất
    movieService.getOldestAnimation({ page: 1 })
      .then(r => setOldest(buildSectionState(r, 'oldestAnimation', t)))
      .catch(() => { })
      .finally(() => done('oldest'));
  }, [t]);

  return (
    <div style={{ background: 'var(--bg-dark)', minHeight: '100vh' }}>
      <HeroBanner movies={hero} loading={loading.hero} />

      <SpotlightSection
        title={latestYear.title || t.sections.latestAnimation}
        items={latestYear.items || []}
        loading={loading.latestYear}
        seeAllLink={latestYear.seeAllLink}
      />

      <MovieRow
        title={t.sections.topAnimation}
        items={hhList}
        loading={loading.hh}
        seeAllLink={`${getPath('list')}/hoat-hinh`}
        ranked
      />

      <SideLabelRow
        title={nhatBan.title || t.sections.latestJapaneseAnimation}
        items={nhatBan.items || []}
        loading={loading.nhatBan}
        seeAllLink={nhatBan.seeAllLink}
      />

      <SideLabelRow
        title={action.title || t.sections.adventureAnimation}
        items={action.items || []}
        loading={loading.action}
        seeAllLink={action.seeAllLink}
      />

      <SideLabelRow
        title={family.title || t.sections.familyAnimation}
        items={family.items || []}
        loading={loading.family}
        seeAllLink={family.seeAllLink}
      />

      <MovieRow
        title={oldest.title || t.sections.oldestAnimation}
        items={oldest.items || []}
        loading={loading.oldest}
        seeAllLink={oldest.seeAllLink}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
