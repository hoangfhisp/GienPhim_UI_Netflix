import ENV from '@/config/env.config';
import { buildImgUrl, parseItems, buildQueryString } from '@/utils/mediaUtils';

const BASE_URL = ENV.OPHIM_BASE_URL;
const CDN_IMAGE = ENV.OPHIM_CDN_IMAGE;

/** Helper ghép URL ảnh cho OPhim */
const imgUrl = (path) => buildImgUrl(path, CDN_IMAGE);

/** Fetch wrapper cho OPhim (tự retry 1 lần sau 400ms nếu gặp 429, 502+ hoặc lỗi mạng) */
const get = async (path, retries = 1) => {
  try {
    const res = await fetch(`${BASE_URL}${path}`);
    if ((res.status === 429 || res.status >= 502) && retries > 0) {
      await new Promise((r) => setTimeout(r, 400));
      return get(path, retries - 1);
    }
    if (!res.ok) {
      const err = new Error(`[OPhim] ${res.status} ${path}`);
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

/**
 * Chuẩn hóa đối tượng phim từ OPhim về định dạng chung của ứng dụng
 */
export const normalizeOphimMovie = (movie) => {
  if (!movie) return null;
  // OPhim returns vertical portrait in thumb_url and horizontal landscape in poster_url;
  // normalize to canonical schema: poster_url = vertical 2:3, thumb_url = horizontal 16:9
  const finalPoster = movie.thumb_url ? imgUrl(movie.thumb_url) : (movie.poster_url ? imgUrl(movie.poster_url) : '/placeholder.jpg');
  const finalThumb = movie.poster_url ? imgUrl(movie.poster_url) : (movie.thumb_url ? imgUrl(movie.thumb_url) : '/placeholder.jpg');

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
    provider: 'ophim',
  };
};

const OPHIM_TYPE_MAP = {
  'phim-bo': 'series',
  'phim-le': 'single',
  'hoat-hinh': 'hoathinh',
  'tv-shows': 'tvshows',
  'series': 'series',
  'single': 'single',
  'hoathinh': 'hoathinh',
  'tvshows': 'tvshows',
};

const LANG_SLUG_TO_SORT_LANG = {
  'phim-vietsub': 'vietsub',
  'phim-thuyet-minh': 'thuyet-minh',
  'phim-long-tieng': 'long-tieng',
  'phim-long-tien': 'long-tieng',
};

/**
 * Tách slug và query parameters nếu slug có dạng "phim-le?country=au-my"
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

  if (mergedOpts.type && OPHIM_TYPE_MAP[mergedOpts.type]) {
    mergedOpts.type = OPHIM_TYPE_MAP[mergedOpts.type];
  }

  return { cleanSlug, opts: mergedOpts };
};

const OPHIM_SLUG_MAP = {
  'series': 'phim-bo',
  'single': 'phim-le',
  'hoathinh': 'hoat-hinh',
  'animation': 'hoat-hinh',
  'tvshows': 'tv-shows',
  'chieurap': 'phim-chieu-rap',
  'phim-moi-cap-nhat': 'phim-moi',
};

const mapOphimSlug = (slug) => OPHIM_SLUG_MAP[slug] || slug;

export const ophimProvider = {
  name: 'OPhim',

  getHome: async () => {
    const res = await get('/v1/api/home');
    const items = parseItems(res);
    return items.map(normalizeOphimMovie);
  },

  getNewMovies: async (opts = {}) => ophimProvider.getMovieList('phim-moi', opts),
  getSingleMovies: async (opts = {}) => ophimProvider.getMovieList('phim-le', opts),
  getSeriesMovies: async (opts = {}) => ophimProvider.getMovieList('phim-bo', opts),
  getTheaterMovies: async (opts = {}) => ophimProvider.getMovieList('phim-chieu-rap', opts),
  getUpcomingMovies: async (opts = {}) => ophimProvider.getMovieList('phim-sap-chieu', opts),
  getDubbedMovies: async (opts = {}) => ophimProvider.getMovieList('phim-long-tieng', opts),
  getVietsubMovies: async (opts = {}) => ophimProvider.getMovieList('phim-vietsub', opts),
  getAnimationMovies: async (opts = {}) => ophimProvider.getMovieList('hoat-hinh', opts),

  getKoreanMovies: async (opts = {}) => ophimProvider.getByCountry('han-quoc', opts),
  getChineseMovies: async (opts = {}) => ophimProvider.getByCountry('trung-quoc', opts),
  getWesternMovies: async (opts = {}) => ophimProvider.getByCountry('au-my', opts),
  getJapanMovies: async (opts = {}) => ophimProvider.getByCountry('nhat-ban', opts),
  getVietnamMovies: async (opts = {}) => ophimProvider.getByCountry('viet-nam', opts),

  /* Semantic methods returning items + seeAllPath + titleKey */
  getOngoingSeries: async (opts = {}) => {
    const res = await ophimProvider.getMovieList('phim-bo-dang-chieu', opts);
    return { ...res, seeAllPath: '/phim-bo-dang-chieu', titleKey: 'ongoingSeries' };
  },
  getCompletedSeries: async (opts = {}) => {
    const res = await ophimProvider.getMovieList('phim-bo-hoan-thanh', opts);
    return { ...res, seeAllPath: '/phim-bo-hoan-thanh', titleKey: 'completedSeries' };
  },
  getKoreanSeries: async (opts = {}) => {
    const res = await ophimProvider.getSeriesMovies({ country: 'han-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=han-quoc', titleKey: 'koreanSeries' };
  },
  getChineseSeries: async (opts = {}) => {
    const res = await ophimProvider.getSeriesMovies({ country: 'trung-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=trung-quoc', titleKey: 'chineseSeries' };
  },
  getThaiSeries: async (opts = {}) => {
    const res = await ophimProvider.getSeriesMovies({ country: 'thai-lan', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=thai-lan', titleKey: 'thaiSeries' };
  },
  getJapaneseSeries: async (opts = {}) => {
    const res = await ophimProvider.getSeriesMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=nhat-ban', titleKey: 'japaneseSeries' };
  },
  getVietnamTheaterMovies: async (opts = {}) => {
    const res = await ophimProvider.getTheaterMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-chieu-rap?country=viet-nam', titleKey: 'vietnameseTheatrical' };
  },
  getVietnamSingleMovies: async (opts = {}) => {
    const res = await ophimProvider.getSingleMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=viet-nam', titleKey: 'vietnameseSingleMovies' };
  },
  getVietnamSeriesMovies: async (opts = {}) => {
    const res = await ophimProvider.getSeriesMovies({ country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/phim-bo?country=viet-nam', titleKey: 'vietnameseSeries' };
  },
  getVietnamRomanceMovies: async (opts = {}) => {
    const res = await ophimProvider.getByCategory('tinh-cam', { country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/tinh-cam?country=viet-nam', titleKey: 'romanceCollection', routeType: 'category' };
  },
  getVietnamFamilyMovies: async (opts = {}) => {
    const res = await ophimProvider.getByCategory('gia-dinh', { country: 'viet-nam', ...opts });
    return { ...res, seeAllPath: '/gia-dinh?country=viet-nam', titleKey: 'familyCollection', routeType: 'category' };
  },
  getMovies2026: async (opts = {}) => {
    const res = await ophimProvider.getSingleMovies({ year: 2026, ...opts });
    return { ...res, seeAllPath: '/phim-le?year=2026', titleKey: 'movies2026' };
  },
  getWesternSingleMovies: async (opts = {}) => {
    const res = await ophimProvider.getSingleMovies({ country: 'au-my', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=au-my', titleKey: 'westernCinema' };
  },
  getKoreanSingleMovies: async (opts = {}) => {
    const res = await ophimProvider.getSingleMovies({ country: 'han-quoc', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=han-quoc', titleKey: 'koreanCinema' };
  },
  getJapaneseSingleMovies: async (opts = {}) => {
    const res = await ophimProvider.getSingleMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/phim-le?country=nhat-ban', titleKey: 'japaneseCinema' };
  },
  getLatestYearAnimation: async (opts = {}) => {
    const res = await ophimProvider.getAnimationMovies({ sort_field: 'year', sort_type: 'desc', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?sort_field=year&sort_type=desc', titleKey: 'latestAnimation' };
  },
  getJapaneseAnimation: async (opts = {}) => {
    const res = await ophimProvider.getAnimationMovies({ country: 'nhat-ban', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?country=nhat-ban', titleKey: 'latestJapaneseAnimation' };
  },
  getAdventureAnimation: async (opts = {}) => {
    const res = await ophimProvider.getAnimationMovies({ category: 'phieu-luu', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?category=phieu-luu', titleKey: 'adventureAnimation' };
  },
  getFamilyAnimation: async (opts = {}) => {
    const res = await ophimProvider.getAnimationMovies({ category: 'gia-dinh', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?category=gia-dinh', titleKey: 'familyAnimation' };
  },
  getOldestAnimation: async (opts = {}) => {
    const res = await ophimProvider.getAnimationMovies({ sort_field: 'modified.time', sort_type: 'asc', ...opts });
    return { ...res, seeAllPath: '/hoat-hinh?sort_field=modified.time&sort_type=asc', titleKey: 'oldestAnimation' };
  },

  getMovieList: async (rawSlug = 'phim-moi', opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    let targetSlug = mapOphimSlug(cleanSlug);
    if (finalOpts.type) {
      if (LANG_SLUG_TO_SORT_LANG[cleanSlug] && !finalOpts.sort_lang) {
        finalOpts.sort_lang = LANG_SLUG_TO_SORT_LANG[cleanSlug];
      }
      targetSlug = mapOphimSlug(finalOpts.type);
      delete finalOpts.type;
    }
    const q = buildQueryString({ page: 1, ...finalOpts });
    const path = `/v1/api/danh-sach/${targetSlug}${q}`;
    const res = await get(path);
    const items = parseItems(res);
    const pagination = res?.data?.params?.pagination || null;
    return {
      items: items.map(normalizeOphimMovie),
      pagination,
    };
  },

  getByCountry: async (rawSlug, opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    const q = buildQueryString({ page: 1, ...finalOpts });
    const path = `/v1/api/quoc-gia/${cleanSlug}${q}`;
    const res = await get(path);
    const items = parseItems(res);
    const pagination = res?.data?.params?.pagination || null;
    return {
      items: items.map(normalizeOphimMovie),
      pagination,
    };
  },

  getByCategory: async (rawSlug, opts = {}) => {
    const { cleanSlug, opts: finalOpts } = parseSlugAndOpts(rawSlug, opts);
    const q = buildQueryString({ page: 1, ...finalOpts });
    const path = `/v1/api/the-loai/${cleanSlug}${q}`;
    const res = await get(path);
    const items = parseItems(res);
    const pagination = res?.data?.params?.pagination || null;
    return {
      items: items.map(normalizeOphimMovie),
      pagination,
    };
  },

  getByYear: async (rawYear, opts = {}) => {
    const { cleanSlug: yearStr, opts: finalOpts } = parseSlugAndOpts(String(rawYear), opts);
    const q = buildQueryString({ page: 1, ...finalOpts });
    const path = `/v1/api/nam/${yearStr}${q}`;
    const res = await get(path);
    const items = parseItems(res);
    const pagination = res?.data?.params?.pagination || null;
    return {
      items: items.map(normalizeOphimMovie),
      pagination,
    };
  },

  searchMovies: async (keyword, page = 1, limit = 24, opts = {}) => {
    const q = buildQueryString({ keyword, page, limit, ...opts });
    const res = await get(`/v1/api/tim-kiem${q}`);
    const items = parseItems(res);
    const pagination = res?.data?.params?.pagination || null;
    return {
      items: items.map(normalizeOphimMovie),
      pagination,
    };
  },

  getFranchiseMovies: async (item, slug) => {
    const tmdbId = item?.tmdb?.id;
    const rawSlug = slug || item?.slug || '';
    if (tmdbId) {
      const res = await ophimProvider.searchMovies(tmdbId, 1, 24, { sort_field: 'name', sort_type: 'asc' });
      const items = parseItems(res).filter(m =>
        m.slug !== rawSlug && String(m.tmdb?.id) === String(tmdbId)
      );
      if (items.length > 0) return items;
    }
    const lastDashIndex = rawSlug.lastIndexOf('-');
    const baseSlug = lastDashIndex > 0 ? rawSlug.substring(0, lastDashIndex) : rawSlug;
    if (!baseSlug) return [];
    const res = await ophimProvider.searchMovies(baseSlug, 1, 24, { sort_field: 'name', sort_type: 'asc' });
    return parseItems(res).filter(m => m.slug !== rawSlug);
  },

  getMovieDetail: async (slug) => {
    const res = await get(`/v1/api/phim/${slug}`);
    if (!res || res.status === 'error' || !res.movie) {
      const err = new Error(`[OPhim] Movie not found: ${slug}`);
      err.status = 404;
      throw err;
    }
    return {
      movie: normalizeOphimMovie(res.movie),
      episodes: res.episodes || [],
      breadCrumb: res.breadCrumb || [],
      provider: 'ophim',
      data: res.data || res,
    };
  },

  getCategories: async () => {
    const res = await get('/v1/api/the-loai');
    return parseItems(res);
  },

  getCountries: async () => {
    const res = await get('/v1/api/quoc-gia');
    return parseItems(res);
  },

  getMovieImages: async (slug) => {
    return get(`/v1/api/phim/${slug}/images`);
  },

  getMoviePeoples: async (slug) => {
    return get(`/v1/api/phim/${slug}/peoples`);
  },

  getMovieKeywords: async (slug) => {
    return get(`/v1/api/phim/${slug}/keywords`);
  },
};

export default ophimProvider;
