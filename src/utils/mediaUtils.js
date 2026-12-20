/**
 * Shared media helper functions for movie providers (OPhim, KKPhim, etc.)
 */

/**
 * Format image filename/path into absolute URL using base CDN URL
 */
export const buildImgUrl = (filename, cdnUrl = '') => {
  if (!filename) return '/placeholder.jpg';
  if (/^(https?:)?\/\//i.test(filename) || filename.startsWith('data:')) {
    return filename;
  }
  let cleanPath = filename.replace(/^\/+/, '');
  if (!cdnUrl) return `/${cleanPath}`;

  const cleanCdn = cdnUrl.replace(/\/+$/, '');

  // Xử lý chống lặp đường dẫn (ví dụ cdnUrl kết thúc bằng /uploads/movies và cleanPath bắt đầu bằng uploads/movies/)
  if (cleanCdn.endsWith('/uploads/movies') && cleanPath.startsWith('uploads/movies/')) {
    cleanPath = cleanPath.replace(/^uploads\/movies\//, '');
  } else if (cleanCdn.endsWith('/uploads') && cleanPath.startsWith('uploads/')) {
    cleanPath = cleanPath.replace(/^uploads\//, '');
  }

  return `${cleanCdn}/${cleanPath}`;
};

/**
 * Standard imgUrl helper fallback
 */
export const imgUrl = (filename) => buildImgUrl(filename, '');

/**
 * Normalize API response arrays safely
 */
export const parseItems = (r) => {
  if (Array.isArray(r)) return r;
  if (Array.isArray(r?.items)) return r.items;
  if (Array.isArray(r?.data?.items)) return r.data.items;
  if (Array.isArray(r?.data)) return r.data;
  return [];
};

/**
 * Extract pagination info from API response
 */
export const parsePagination = (r) => {
  const pg = r?.pagination || r?.data?.params?.pagination;
  if (!pg) return { currentPage: 1, totalPages: 1, totalItems: 0, totalItemsPerPage: 24, pageRanges: 5 };
  return {
    currentPage: pg.currentPage ?? 1,
    totalItems: pg.totalItems ?? 0,
    totalItemsPerPage: pg.totalItemsPerPage ?? 24,
    pageRanges: pg.pageRanges ?? 5,
    totalPages: Math.ceil((pg.totalItems ?? 0) / (pg.totalItemsPerPage ?? 24)),
  };
};

/**
 * Build query string from params object (skips empty/null/undefined)
 */
export const buildQueryString = (params = {}) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v);
  });
  const str = p.toString();
  return str ? `?${str}` : '';
};

/**
 * Convert YouTube URL to YouTube embed URL
 */
export const getYouTubeEmbed = (url) => {
  if (!url) return '';
  const match =
    url.match(/[?&]v=([A-Za-z0-9_-]{11})/) ||
    url.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) ||
    url.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/);
  if (match) return `https://www.youtube.com/embed/${match[1]}?playsinline=1&enablejsapi=1&rel=0&modestbranding=1`;
  return url;
};
