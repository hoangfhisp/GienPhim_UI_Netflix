import ENV from '@/config/env.config';
import { buildImgUrl, parseItems, buildQueryString } from '@/utils/mediaUtils';

const BASE_URL = ENV.KKPHIM_BASE_URL;
const CDN_IMAGE = ENV.KKPHIM_CDN_IMAGE;

/** Helper ghép URL ảnh cho KKPhim (hỗ trợ bare filename từ v1/classic responses) */
const imgUrl = (path, { pathImage = '', cdnImage = '' } = {}) => {
  if (!path) return '/placeholder.jpg';
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:')) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, '');
  const baseCdn = (cdnImage || CDN_IMAGE).replace(/\/+$/, '');

  // Bare filename (e.g. "abc.jpg"): preserve response pathImage or fallback to /upload/vod/
  if (!cleanPath.includes('/')) {
    const base = pathImage ? pathImage.replace(/\/+$/, '') : `${baseCdn}/upload/vod`;
    return `${base}/${cleanPath}`;
  }

  return buildImgUrl(path, baseCdn);
};

const extractImageOpts = (res) => ({
  pathImage: res?.pathImage || res?.data?.pathImage || '',
  cdnImage: res?.data?.APP_DOMAIN_CDN_IMAGE || '',
});

/**
 * Chuẩn hóa đối tượng phim từ KKPhim về định dạng chung
 */
export const normalizeKKPhimMovie = (movie, imgOpts = {}) => {
  if (!movie) return null;
  const finalThumb = movie.thumb_url ? imgUrl(movie.thumb_url, imgOpts) : (movie.poster_url ? imgUrl(movie.poster_url, imgOpts) : '/placeholder.jpg');
  const finalPoster = movie.poster_url ? imgUrl(movie.poster_url, imgOpts) : (movie.thumb_url ? imgUrl(movie.thumb_url, imgOpts) : '/placeholder.jpg');

  return {
    ...movie,
    id: movie._id || movie.id || movie.slug,
    name: movie.name || '',
    origin_name: movie.origin_name || '',
    slug: movie.slug || '',
    thumb_url: finalThumb,
    poster_url: finalPoster,
    type: movie.type || 'single',
    year: movie.year || '',
    quality: movie.quality || 'HD',
    lang: movie.lang || 'Vietsub',
    episode_current: movie.episode_current || '',
    provider: 'kkphim',
  };
};

/** Fetch wrapper (tự retry 1 lần sau 400ms nếu gặp 429, 502+ hoặc lỗi mạng) */
const get = async (path, retries = 1) => {
  try {
    const res = await fetch(`${BASE_URL}${path}`);
    if ((res.status === 429 || res.status >= 502) && retries > 0) {
      await new Promise((r) => setTimeout(r, 400));
      return get(path, retries - 1);
    }
    if (!res.ok) {
      const err = new Error(`[KKPhim] ${res.status} ${path}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  } catch (err) {
    if (err instanceof TypeError && retries > 0) {
      await new Promise((r) => setTimeout(r, 400));
      return get(path, retries - 1);
    }
    throw err;
  }
};

/** Try v1 endpoint first, fallback to classic endpoint; rethrow immediately on 429 */
const getWithClassicFallback = async (v1Path, classicPath) => {
  try {
    return await get(v1Path);
  } catch (err) {
    if (err?.status === 429) throw err;
    return await get(classicPath);
  }
};

const KKPHIM_TYPE_MAP = {
  'series': 'phim-bo',
  'single': 'phim-le',
  'hoathinh': 'hoat-hinh',
  'animation': 'hoat-hinh',
  'tvshows': 'tv-shows',
  'phim-bo': 'phim-bo',
  'phim-le': 'phim-le',
  'hoat-hinh': 'hoat-hinh',
  'tv-shows': 'tv-shows',
};

/**
 * Tách slug và query parameters cho KKPhim
 */
const parseSlugAndOpts = (rawSlug = 'phim-moi', opts = {}) => {
  let cleanSlug = String(rawSlug || 'phim-moi');
  let mergedOpts = { ...opts };

  if (cleanSlug.includes('?')) {
    const [baseSlug, queryString] = cleanSlug.split('?');
    cleanSlug = baseSlug;
    const urlParams = new URLSearchParams(queryString);
    urlParams.forEach((val, key) => {
      if (mergedOpts[key] === undefined) {
        mergedOpts[key] = val;
      }
    });
  }

  if (mergedOpts.type && KKPHIM_TYPE_MAP[mergedOpts.type]) {
    mergedOpts.type = KKPHIM_TYPE_MAP[mergedOpts.type];
  }

  return { cleanSlug, opts: mergedOpts };
};

const KKPHIM_SLUG_MAP = {
  'series': 'phim-bo',
  'single': 'phim-le',
  'hoathinh': 'hoat-hinh',
  'animation': 'hoat-hinh',
  'tvshows': 'tv-shows',
  'chieurap': 'phim-chieu-rap',
  'phim-moi': 'phim-moi-cap-nhat',
  'phim-long-tien': 'phim-long-tieng',
  'phim-bo-dang-chieu': 'phim-bo',
  'phim-bo-hoan-thanh': 'phim-bo',
};

const mapKKPhimSlug = (slug) => KKPHIM_SLUG_MAP[slug] || slug;

const LANG_SLUG_TO_SORT_LANG = {
  'phim-vietsub': 'vietsub',
  'phim-thuyet-minh': 'thuyet-minh',
  'phim-long-tieng': 'long-tieng',
  'phim-long-tien': 'long-tieng',
};

export const kkphimProvider = {
  name: 'KKPhim',

  getHome: async () => {
    for (const path of ['/danh-sach/phim-moi-cap-nhat-v3?page=1', '/v1/api/home']) {
      try {
        const res = await get(path);
        const items = parseItems(res);
        if (items.length > 0) {
          const imgOpts = extractImageOpts(res);
          return items.map((m) => normalizeKKPhimMovie(m, imgOpts));
        }
      } catch (err) {
        if (err?.status === 429) throw err;
        // Try next home endpoint
      }
    }
    const res = await get('/danh-sach/phim-moi-cap-nhat?page=1');
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    return items.map((m) => normalizeKKPhimMovie(m, imgOpts));
  },

  getNewMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-moi-cap-nhat', opts),
  getSingleMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-le', opts),
  getSeriesMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-bo', opts),
  getTheaterMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-chieu-rap', opts),
  getUpcomingMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-sap-chieu', opts),
  getDubbedMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-long-tieng', opts),
  getVietsubMovies: async (opts = {}) => kkphimProvider.getMovieList('phim-vietsub', opts),
  getAnimationMovies: async (opts = {}) => kkphimProvider.getMovieList('hoat-hinh', opts),

  getKoreanMovies: async (opts = {}) => kkphimProvider.getByCountry('han-quoc', opts),
  getChineseMovies: async (opts = {}) => kkphimProvider.getByCountry('trung-quoc', opts),
  getWesternMovies: async (opts = {}) => kkphimProvider.getByCountry('au-my', opts),
  getJapanMovies: async (opts = {}) => kkphimProvider.getByCountry('nhat-ban', opts),
  getVietnamMovies: async (opts = {}) => kkphimProvider.getByCountry('viet-nam', opts),

  /* Semantic methods returning items + seeAllPath + titleKey */
  getOngoingSeries: async (opts = {}) => {
    const res = await kkphimProvider.getMovieList('phim-bo', { sort_field: 'modified.time', sort_type: 'desc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?sort_field=modified.time&sort_type=desc', titleKey: 'latestSeries' };
  },
  getCompletedSeries: async (opts = {}) => {
    const res = await kkphimProvider.getMovieList('phim-bo', { sort_field: 'modified.time', sort_type: 'asc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?sort_field=modified.time&sort_type=asc', titleKey: 'oldestSeries' };
  },
  getKoreanSeries: async (opts = {}) => {
    const res = await kkphimProvider.getSeriesMovies({ country: 'han-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=han-quoc', titleKey: 'koreanSeries' };
  },
  getChineseSeries: async (opts = {}) => {
    const res = await kkphimProvider.getSeriesMovies({ country: 'trung-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=trung-quoc', titleKey: 'chineseSeries' };
  },
  getThaiSeries: async (opts = {}) => {
    const res = await kkphimProvider.getSeriesMovies({ country: 'thai-lan', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=thai-lan', titleKey: 'thaiSeries' };
  },
  getJapaneseSeries: async (opts = {}) => {
    const res = await kkphimProvider.getSeriesMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=nhat-ban', titleKey: 'japaneseSeries' };
  },
  getVietnamTheaterMovies: async (opts = {}) => {
    const res = await kkphimProvider.getTheaterMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-chieu-rap?country=viet-nam', titleKey: 'vietnameseTheatrical' };
  },
  getVietnamSingleMovies: async (opts = {}) => {
    const res = await kkphimProvider.getSingleMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=viet-nam', titleKey: 'vietnameseSingleMovies' };
  },
  getVietnamSeriesMovies: async (opts = {}) => {
    const res = await kkphimProvider.getSeriesMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=viet-nam', titleKey: 'vietnameseSeries' };
  },
  getVietnamRomanceMovies: async (opts = {}) => {
    const res = await kkphimProvider.getByCategory('tinh-cam', { country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/tinh-cam?country=viet-nam', titleKey: 'romanceCollection', routeType: 'category' };
  },
  getVietnamFamilyMovies: async (opts = {}) => {
    const res = await kkphimProvider.getByCategory('gia-dinh', { country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/gia-dinh?country=viet-nam', titleKey: 'familyCollection', routeType: 'category' };
  },
  getMovies2026: async (opts = {}) => {
    const res = await kkphimProvider.getSingleMovies({ year: 2026, ...opts });
    return { ...res, seeAllPath: '/phim-le?year=2026', titleKey: 'movies2026' };
  },
  getWesternSingleMovies: async (opts = {}) => {
    const res = await kkphimProvider.getSingleMovies({ country: 'au-my', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=au-my', titleKey: 'westernCinema' };
  },
  getKoreanSingleMovies: async (opts = {}) => {
    const res = await kkphimProvider.getSingleMovies({ country: 'han-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=han-quoc', titleKey: 'koreanCinema' };
  },
  getJapaneseSingleMovies: async (opts = {}) => {
    const res = await kkphimProvider.getSingleMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=nhat-ban', titleKey: 'japaneseCinema' };
  },
  getLatestYearAnimation: async (opts = {}) => {
    const res = await kkphimProvider.getAnimationMovies({ sort_field: 'year', sort_type: 'desc', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?sort_field=year&sort_type=desc', titleKey: 'latestAnimation' };
  },
  getJapaneseAnimation: async (opts = {}) => {
    const res = await kkphimProvider.getAnimationMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?country=nhat-ban', titleKey: 'latestJapaneseAnimation' };
  },
  getAdventureAnimation: async (opts = {}) => {
    const res = await kkphimProvider.getAnimationMovies({ category: 'phieu-luu', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?category=phieu-luu', titleKey: 'adventureAnimation' };
  },
  getFamilyAnimation: async (opts = {}) => {
    const res = await kkphimProvider.getAnimationMovies({ category: 'gia-dinh', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?category=gia-dinh', titleKey: 'familyAnimation' };
  },
  getOldestAnimation: async (opts = {}) => {
    const res = await kkphimProvider.getAnimationMovies({ sort_field: 'modified.time', sort_type: 'asc', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?sort_field=modified.time&sort_type=asc', titleKey: 'oldestAnimation' };
  },

  getMovieList: async (rawSlug = 'phim-moi', opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    let targetSlug = mapKKPhimSlug(cleanSlug);
    if (finalOpts.type) {
      if (LANG_SLUG_TO_SORT_LANG[cleanSlug] && !finalOpts.sort_lang) {
        finalOpts.sort_lang = LANG_SLUG_TO_SORT_LANG[cleanSlug];
      }
      targetSlug = mapKKPhimSlug(finalOpts.type);
      delete finalOpts.type;
    }
    const q = buildQueryString({ page: 1, ...finalOpts });
    const res = await getWithClassicFallback(
      `/v1/api/danh-sach/${targetSlug}${q}`,
      `/danh-sach/${targetSlug}${q}`
    );
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    const pagination = res?.data?.params?.pagination || res?.pagination || null;
    return {
      items: items.map((m) => normalizeKKPhimMovie(m, imgOpts)),
      pagination,
      titlePage: res?.data?.titlePage || '',
    };
  },

  getByCountry: async (rawSlug, opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    let res;
    if (finalOpts.type) {
      const typeSlug = mapKKPhimSlug(finalOpts.type);
      delete finalOpts.type;
      const q = buildQueryString({ page: 1, country: cleanSlug, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/danh-sach/${typeSlug}${q}`,
        `/danh-sach/${typeSlug}${q}`
      );
    } else {
      const q = buildQueryString({ page: 1, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/quoc-gia/${cleanSlug}${q}`,
        `/quoc-gia/${cleanSlug}${q}`
      );
    }
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    const pagination = res?.data?.params?.pagination || res?.pagination || null;
    return {
      items: items.map((m) => normalizeKKPhimMovie(m, imgOpts)),
      pagination,
      titlePage: res?.data?.titlePage || '',
    };
  },

  getByCategory: async (rawSlug, opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    let res;
    if (finalOpts.type) {
      const typeSlug = mapKKPhimSlug(finalOpts.type);
      delete finalOpts.type;
      const q = buildQueryString({ page: 1, category: cleanSlug, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/danh-sach/${typeSlug}${q}`,
        `/danh-sach/${typeSlug}${q}`
      );
    } else {
      const q = buildQueryString({ page: 1, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/the-loai/${cleanSlug}${q}`,
        `/the-loai/${cleanSlug}${q}`
      );
    }
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    const pagination = res?.data?.params?.pagination || res?.pagination || null;
    return {
      items: items.map((m) => normalizeKKPhimMovie(m, imgOpts)),
      pagination,
      titlePage: res?.data?.titlePage || '',
    };
  },

  getByYear: async (rawYear, opts = {}) => {
    const { cleanSlug: yearStr, opts: finalOpts } = parseSlugAndOpts(String(rawYear), opts);
    let res;
    if (finalOpts.type) {
      const typeSlug = mapKKPhimSlug(finalOpts.type);
      delete finalOpts.type;
      const q = buildQueryString({ page: 1, year: yearStr, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/danh-sach/${typeSlug}${q}`,
        `/danh-sach/${typeSlug}${q}`
      );
    } else {
      const q = buildQueryString({ page: 1, ...finalOpts });
      res = await getWithClassicFallback(
        `/v1/api/nam/${yearStr}${q}`,
        `/nam/${yearStr}${q}`
      );
    }
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    const pagination = res?.data?.params?.pagination || res?.pagination || null;
    return {
      items: items.map((m) => normalizeKKPhimMovie(m, imgOpts)),
      pagination,
      titlePage: res?.data?.titlePage || '',
    };
  },

  searchMovies: async (keyword, page = 1, limit = 24, opts = {}) => {
    const q = buildQueryString({ keyword, page, limit, ...opts });
    const res = await getWithClassicFallback(
      `/v1/api/tim-kiem${q}`,
      `/tim-kiem${q}`
    );
    const items = parseItems(res);
    const imgOpts = extractImageOpts(res);
    const pagination = res?.data?.params?.pagination || res?.pagination || null;
    return {
      items: items.map((m) => normalizeKKPhimMovie(m, imgOpts)),
      pagination,
      titlePage: res?.data?.titlePage || '',
    };
  },

  getFranchiseMovies: async (item, slug) => {
    const rawSlug = slug || item?.slug || '';

    const stripSeasonSuffix = (str = '') =>
      String(str)
        .replace(/(\s*[([\]]?\s*(phần|phan|season|ss|mùa|mua|part|tập|tap)\s*\d+\s*[)\]]?\s*)+$/i, '')
        .trim();

    const normalizeTitle = (str = '') =>
      stripSeasonSuffix(str)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const extractBaseKeyword = () => {
      if (item?.name) {
        let base = stripSeasonSuffix(item.name);
        if (base.includes(':')) {
          const prefix = base.split(':')[0].trim();
          if (prefix.length >= 4) base = prefix;
        } else if (base.includes('/')) {
          const prefix = base.split('/')[0].trim();
          if (prefix.length >= 4) base = prefix;
        }
        if (base) return base;
      }
      const cleanSlug = rawSlug.replace(/-(phan|season|mua|part|ss)-\d+$/i, '');
      return cleanSlug.replace(/-/g, ' ').trim();
    };

    const keyword = extractBaseKeyword();
    if (!keyword) return [];

    const res = await kkphimProvider.searchMovies(keyword, 1, 24, { sort_field: 'year', sort_type: 'asc' });
    const candidates = parseItems(res).filter(m => m && m.slug && m.slug !== rawSlug);

    const baseNorm = normalizeTitle(keyword);
    const originNorm = normalizeTitle(item?.origin_name || '');
    const tmdbId = item?.tmdb?.id ? String(item.tmdb.id) : null;
    const isTvTmdb = tmdbId && item?.tmdb?.type === 'tv';

    const filtered = candidates.filter(m => {
      if (isTvTmdb) {
        if (m.tmdb?.id) return String(m.tmdb.id) === tmdbId;
        if (item?.type && m.type && m.type !== item.type) return false;
        return baseNorm.length >= 3 && normalizeTitle(m.name) === baseNorm;
      }

      if (item?.type && m.type && m.type !== item.type) return false;

      const mNameNorm = normalizeTitle(m.name);
      const mOriginNorm = normalizeTitle(m.origin_name || '');
      const nameMatches = baseNorm.length >= 3 && mNameNorm.startsWith(baseNorm);
      const originMatches = originNorm.length >= 4 && mOriginNorm.startsWith(originNorm);
      return nameMatches || originMatches;
    });

    return filtered.sort((a, b) => {
      const sa = Number(a?.tmdb?.season);
      const sb = Number(b?.tmdb?.season);
      if (!Number.isNaN(sa) && !Number.isNaN(sb) && sa !== sb) return sa - sb;
      return (Number(a?.year) || 0) - (Number(b?.year) || 0);
    });
  },

  getMovieDetail: async (slug) => {
    let res;
    try {
      res = await get(`/v1/api/phim/${slug}`);
    } catch {
      res = await get(`/phim/${slug}`);
    }

    const movie = res?.movie || res?.data?.item;
    if (!movie) {
      const err = new Error(`[KKPhim] Movie not found: ${slug}`);
      err.status = 404;
      throw err;
    }
    return {
      movie: normalizeKKPhimMovie(movie, extractImageOpts(res)),
      episodes: res.episodes || res?.data?.item?.episodes || [],
      breadCrumb: res.breadCrumb || res?.data?.breadCrumb || [],
      provider: 'kkphim',
      data: res.data || res,
    };
  },

  getCategories: async () => {
    try {
      const res = await get('/v1/api/the-loai');
      return parseItems(res);
    } catch {
      const res = await get('/the-loai');
      return parseItems(res);
    }
  },

  getCountries: async () => {
    try {
      const res = await get('/v1/api/quoc-gia');
      return parseItems(res);
    } catch {
      const res = await get('/quoc-gia');
      return parseItems(res);
    }
  },

  getMovieImages: async (slug) => {
    try {
      return await get(`/v1/api/phim/${slug}/images`);
    } catch {
      return { data: { items: [] } };
    }
  },

  getMoviePeoples: async (slug) => {
    try {
      return await get(`/v1/api/phim/${slug}/peoples`);
    } catch {
      return { success: false, data: null };
    }
  },

  getMovieKeywords: async (slug) => {
    try {
      return await get(`/v1/api/phim/${slug}/keywords`);
    } catch {
      return { data: { keywords: [] } };
    }
  },
};

export default kkphimProvider;
