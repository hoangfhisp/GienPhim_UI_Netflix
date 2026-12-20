import api from './api';
import { getEffectiveServer } from './movieService';

export const movieApi = {
  // Favorites
  getFavorites: (page = 1, size = 20, source = getEffectiveServer()) =>
    api.get(`/api/movies/favorites?page=${page}&size=${size}&source=${source}`),
  addFavorite: (slug, source = getEffectiveServer()) =>
    api.post('/api/movies/favorites', { slug, source }),
  checkFavorite: (slug, source = getEffectiveServer()) =>
    api.get(`/api/movies/favorites/check/${slug}?source=${source}`),
  removeFavorite: (favoriteId) =>
    api.delete('/api/movies/favorites', { data: { favoriteId } }),
  removeFavorites: (favoriteIds) =>
    api.delete('/api/movies/favorites', { data: { favoriteIds } }),

  // History
  getHistory: (page = 1, size = 20, source = getEffectiveServer()) =>
    api.get(`/api/movies/history?page=${page}&size=${size}&source=${source}`),
  saveHistory: (slug, episode, episodeSlug, server = 0, timePos = 0, source = getEffectiveServer()) =>
    api.post('/api/movies/history', {
      slug,
      episode,
      episodeSlug,
      server: Number(server) || 0,
      timePos: Math.floor(Number(timePos) || 0),
      source,
    }),
  removeHistory: (historyId) =>
    api.delete('/api/movies/history', { data: { historyId } }),
  removeHistories: (historyIds) =>
    api.delete('/api/movies/history', { data: { historyIds } }),
  clearAllHistory: (source = getEffectiveServer()) =>
    api.delete('/api/movies/history', { data: { deleteAll: true, source } }),
};
