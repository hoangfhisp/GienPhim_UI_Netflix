import ophimProvider from './providers/ophimProvider';
import kkphimProvider from './providers/kkphimProvider';
import { imgUrl, getYouTubeEmbed, parseItems, parsePagination } from '@/utils/mediaUtils';

export { imgUrl, getYouTubeEmbed, parseItems, parsePagination };

const PROVIDER_COOLDOWN_MS = 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const CACHE_TTL_METADATA_MS = 30 * 60 * 1000; // 30 phút cho categories/countries
const CACHE_TTL_SEARCH_MS = 2 * 60 * 1000;    // 2 phút cho search
const CACHE_TTL_DEFAULT_MS = 5 * 60 * 1000;   // 5 phút cho list/detail/images/peoples

const providerFailureUntil = { ophim: 0, kkphim: 0 };
const providerConsecutiveFailures = { ophim: 0, kkphim: 0 };
let lastResolvedProvider = 'kkphim';

const responseCache = new Map();
const inFlightRequests = new Map();

const getCacheTtl = (actionName) => {
  if (actionName === 'getCategories' || actionName === 'getCountries') return CACHE_TTL_METADATA_MS;
  if (actionName === 'searchMovies') return CACHE_TTL_SEARCH_MS;
  return CACHE_TTL_DEFAULT_MS;
};

const setCachedResponse = (key, data, ttlMs) => {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + ttlMs });
};

const isCacheableResult = (result) => {
  if (!result) return false;
  if (Array.isArray(result)) return result.length > 0;
  if (typeof result !== 'object') return false;

  if (result.success === false) return false;
  if (Array.isArray(result.items) && result.items.length === 0 && !result.movie) return false;

  if (result.data && typeof result.data === 'object') {
    if (Array.isArray(result.data.items) && result.data.items.length === 0) return false;
    if (Array.isArray(result.data.images) && result.data.images.length === 0) return false;
    if (Array.isArray(result.data.keywords) && result.data.keywords.length === 0) return false;
  }

  return true;
};

const withCacheAndDedup = (cacheKey, ttlMs, fetcher) => {
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.data);
  }
  if (cached) responseCache.delete(cacheKey);

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = fetcher()
    .then((result) => {
      if (isCacheableResult(result)) {
        setCachedResponse(cacheKey, result, ttlMs);
      }
      return result;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

const getProviderKey = (provider) => (provider === kkphimProvider ? 'kkphim' : 'ophim');

/**
 * Quản lý cấu hình Nguồn phim / Server
 */
export const getActiveServer = () => {
  return localStorage.getItem('gp_server') || 'auto';
};

export const getEffectiveServer = () => {
  const pref = getActiveServer();
  if (pref === 'kkphim' || pref === 'ophim') return pref;
  return lastResolvedProvider || 'kkphim';
};

export const setActiveServer = (serverKey) => {
  localStorage.setItem('gp_server', serverKey);
  responseCache.clear();
  window.dispatchEvent(new CustomEvent('gp_server_changed', { detail: serverKey }));
};

function getOrderedProviders() {
  const pref = getActiveServer();
  if (pref === 'kkphim') {
    return [kkphimProvider];
  }
  if (pref === 'ophim') {
    return [ophimProvider];
  }
  // 'auto': ưu tiên KKPhim trước, OPhim dự phòng; bỏ qua provider đang trong thời gian cooldown
  const all = [kkphimProvider, ophimProvider];
  const now = Date.now();
  const healthy = all.filter((p) => (providerFailureUntil[getProviderKey(p)] || 0) <= now);
  return healthy.length > 0 ? healthy : all;
}

/**
 * Hàm thực thi với cơ chế tự động Fallback (Chuyển sang nguồn tiếp theo nếu nguồn trước bị lỗi)
 */
function executeWithFallback(actionName, ...args) {
  const cacheKey = `${getActiveServer()}:${actionName}:${JSON.stringify(args)}`;
  return withCacheAndDedup(cacheKey, getCacheTtl(actionName), async () => {
    let lastError = null;
    const currentProviders = getOrderedProviders();
    const isAuto = getActiveServer() === 'auto';

    for (const provider of currentProviders) {
      if (typeof provider[actionName] !== 'function') continue;
      const key = getProviderKey(provider);

      try {
        const result = await provider[actionName](...args);

        // Kiểm tra kết quả hợp lệ tùy loại API
        if (Array.isArray(result) && result.length > 0) {
          providerFailureUntil[key] = 0;
          providerConsecutiveFailures[key] = 0;
          if (isAuto) lastResolvedProvider = key;
          return result;
        }
        if (result && typeof result === 'object') {
          if (Array.isArray(result.items) || result.movie || result.data) {
            providerFailureUntil[key] = 0;
            providerConsecutiveFailures[key] = 0;
            if (isAuto) lastResolvedProvider = key;
            return result;
          }
        }
      } catch (err) {
        lastError = err;
        // Chỉ cooldown khi lỗi server (5xx) hoặc lỗi mạng liên tiếp >= 2 lần;
        // không ban provider vì lỗi client (4xx như 400, 404, 422, 429).
        const isServerOrNetworkError = !err?.status || err.status >= 500;
        if (isAuto && isServerOrNetworkError) {
          providerConsecutiveFailures[key] += 1;
          if (providerConsecutiveFailures[key] >= 2) {
            providerFailureUntil[key] = Date.now() + PROVIDER_COOLDOWN_MS;
          }
        }
        console.warn(`[movieService] Provider "${provider.name}" failed for action "${actionName}":`, err.message);
      }
    }

    console.error(`[movieService] Tất cả các providers đều thất bại cho "${actionName}". Lỗi cuối:`, lastError);

    if (actionName === 'getHome') return [];
    if (actionName === 'getMovieDetail') throw lastError || new Error(`[movieService] Không tìm thấy phim.`);
    return { items: [], pagination: null };
  });
}



export const movieService = {
  getHome: () => executeWithFallback('getHome'),
  getMovieList: (slug = 'phim-moi', opts = {}) => executeWithFallback('getMovieList', slug, opts),
  getNewMovies: (opts = {}) => executeWithFallback('getNewMovies', opts),
  getSingleMovies: (opts = {}) => executeWithFallback('getSingleMovies', opts),
  getSeriesMovies: (opts = {}) => executeWithFallback('getSeriesMovies', opts),
  getOngoingSeries: (opts = {}) => executeWithFallback('getOngoingSeries', opts),
  getCompletedSeries: (opts = {}) => executeWithFallback('getCompletedSeries', opts),
  getKoreanSeries: (opts = {}) => executeWithFallback('getKoreanSeries', opts),
  getChineseSeries: (opts = {}) => executeWithFallback('getChineseSeries', opts),
  getThaiSeries: (opts = {}) => executeWithFallback('getThaiSeries', opts),
  getJapaneseSeries: (opts = {}) => executeWithFallback('getJapaneseSeries', opts),
  getVietnamTheaterMovies: (opts = {}) => executeWithFallback('getVietnamTheaterMovies', opts),
  getVietnamSingleMovies: (opts = {}) => executeWithFallback('getVietnamSingleMovies', opts),
  getVietnamSeriesMovies: (opts = {}) => executeWithFallback('getVietnamSeriesMovies', opts),
  getVietnamRomanceMovies: (opts = {}) => executeWithFallback('getVietnamRomanceMovies', opts),
  getVietnamFamilyMovies: (opts = {}) => executeWithFallback('getVietnamFamilyMovies', opts),
  getMovies2026: (opts = {}) => executeWithFallback('getMovies2026', opts),
  getWesternSingleMovies: (opts = {}) => executeWithFallback('getWesternSingleMovies', opts),
  getKoreanSingleMovies: (opts = {}) => executeWithFallback('getKoreanSingleMovies', opts),
  getJapaneseSingleMovies: (opts = {}) => executeWithFallback('getJapaneseSingleMovies', opts),
  getLatestYearAnimation: (opts = {}) => executeWithFallback('getLatestYearAnimation', opts),
  getJapaneseAnimation: (opts = {}) => executeWithFallback('getJapaneseAnimation', opts),
  getAdventureAnimation: (opts = {}) => executeWithFallback('getAdventureAnimation', opts),
  getFamilyAnimation: (opts = {}) => executeWithFallback('getFamilyAnimation', opts),
  getOldestAnimation: (opts = {}) => executeWithFallback('getOldestAnimation', opts),
  getTheaterMovies: (opts = {}) => executeWithFallback('getTheaterMovies', opts),
  getUpcomingMovies: (opts = {}) => executeWithFallback('getUpcomingMovies', opts),
  getDubbedMovies: (opts = {}) => executeWithFallback('getDubbedMovies', opts),
  getVietsubMovies: (opts = {}) => executeWithFallback('getVietsubMovies', opts),
  getAnimationMovies: (opts = {}) => executeWithFallback('getAnimationMovies', opts),
  getByCountry: (slug, opts = {}) => executeWithFallback('getByCountry', slug, opts),
  getKoreanMovies: (opts = {}) => executeWithFallback('getKoreanMovies', opts),
  getChineseMovies: (opts = {}) => executeWithFallback('getChineseMovies', opts),
  getWesternMovies: (opts = {}) => executeWithFallback('getWesternMovies', opts),
  getJapanMovies: (opts = {}) => executeWithFallback('getJapanMovies', opts),
  getVietnamMovies: (opts = {}) => executeWithFallback('getVietnamMovies', opts),
  getByCategory: (slug, opts = {}) => executeWithFallback('getByCategory', slug, opts),
  getByYear: (year, opts = {}) => executeWithFallback('getByYear', year, opts),
  searchMovies: (keyword, page = 1, limit = 24, opts = {}) => executeWithFallback('searchMovies', keyword, page, limit, opts),
  getMovieDetail: (slug) => executeWithFallback('getMovieDetail', slug),
  getMovieDetailBySource: (slug, source) => {
    if (source === 'ophim' || source === 'kkphim') {
      const cacheKey = `source:${source}:${slug}`;
      const provider = source === 'ophim' ? ophimProvider : kkphimProvider;
      return withCacheAndDedup(cacheKey, CACHE_TTL_DEFAULT_MS, () => provider.getMovieDetail(slug));
    }
    return executeWithFallback('getMovieDetail', slug);
  },
  getCategories: () => executeWithFallback('getCategories'),
  getCountries: () => executeWithFallback('getCountries'),
  getMovieImages: (slug) => executeWithFallback('getMovieImages', slug),
  getMoviePeoples: (slug) => executeWithFallback('getMoviePeoples', slug),
  getMovieKeywords: (slug) => executeWithFallback('getMovieKeywords', slug),
  getFranchiseMovies: (item, slug) => executeWithFallback('getFranchiseMovies', item, slug),

  getRelatedMoviesByKeywords: async (slug, currentSlug) => {
    try {
      let keywords = [];
      try {
        const r = await movieService.getMovieKeywords(slug);
        keywords = (r?.data?.keywords ?? []).filter(k => (k.name_vn || k.name) && (k.name_vn || k.name).length > 3);
      } catch {
        // Ignore keyword fetch failure and fall back to slug-based search
      }

      let terms = [];
      if (keywords.length > 0) {
        // Trộn ngẫu nhiên danh sách keywords và chọn tối đa 2 keywords để giảm tải API
        const shuffledKw = [...keywords].sort(() => Math.random() - 0.5);
        terms = shuffledKw.slice(0, 2).map(k => k.name_vn || k.name);
      } else {
        // Fallback: nếu không có keywords từ API, tìm kiếm bằng từ khóa tách từ slug
        const baseSlug = slug.includes('-') ? slug.split('-').slice(0, 2).join(' ') : slug;
        if (baseSlug) terms.push(baseSlug);
      }

      if (!terms.length) return [];

      // Tìm kiếm song song (Promise.all) cho các keywords
      const results = await Promise.all(
        terms.map(kw => movieService.searchMovies(kw, 1, 10).then(parseItems).catch(() => []))
      );

      // Gộp kết quả và khử trùng lặp bằng Set O(1)
      const targetSlug = currentSlug || slug;
      const seen = new Set([targetSlug]);
      const merged = results.flat().filter(m => {
        if (!m || !m.slug || seen.has(m.slug)) return false;
        seen.add(m.slug);
        return true;
      });

      // Xáo trộn ngẫu nhiên kết quả (Fisher-Yates Shuffle) giúp danh sách luôn tươi mới
      for (let i = merged.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [merged[i], merged[j]] = [merged[j], merged[i]];
      }

      return merged.slice(0, 18);
    } catch {
      return [];
    }
  },
};

/* Named exports để tiện import destructured */
export const getHome = movieService.getHome;
export const getMovieList = movieService.getMovieList;
export const getNewMovies = movieService.getNewMovies;
export const getSingleMovies = movieService.getSingleMovies;
export const getSeriesMovies = movieService.getSeriesMovies;
export const getTheaterMovies = movieService.getTheaterMovies;
export const getUpcomingMovies = movieService.getUpcomingMovies;
export const getDubbedMovies = movieService.getDubbedMovies;
export const getVietsubMovies = movieService.getVietsubMovies;
export const getAnimationMovies = movieService.getAnimationMovies;
export const getByCountry = movieService.getByCountry;
export const getKoreanMovies = movieService.getKoreanMovies;
export const getChineseMovies = movieService.getChineseMovies;
export const getWesternMovies = movieService.getWesternMovies;
export const getJapanMovies = movieService.getJapanMovies;
export const getVietnamMovies = movieService.getVietnamMovies;
export const getByCategory = movieService.getByCategory;
export const getByYear = movieService.getByYear;
export const searchMovies = movieService.searchMovies;
export const getMovieDetail = movieService.getMovieDetail;
export const getMovieDetailBySource = movieService.getMovieDetailBySource;
export const getCategories = movieService.getCategories;
export const getCountries = movieService.getCountries;
export const getMovieImages = movieService.getMovieImages;
export const getMoviePeoples = movieService.getMoviePeoples;
export const getMovieKeywords = movieService.getMovieKeywords;
export const getFranchiseMovies = movieService.getFranchiseMovies;
export const getRelatedMoviesByKeywords = movieService.getRelatedMoviesByKeywords;

export default movieService;
