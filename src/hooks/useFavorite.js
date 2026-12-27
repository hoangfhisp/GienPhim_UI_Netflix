import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { movieApi } from '@/services/movieApi';
import { useAuth } from '@/contexts/AuthContext';
import { getPath } from '@/utils/lang';

/**
 * Shared favorite-movie toggle & status check hook for MovieDetailPage and WatchPage.
 */
export function useFavorite(slug, provider) {
  const { isAuthenticated, selectedProfile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [isSaved, setIsSaved] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [favoriteId, setFavoriteId] = useState(null);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !selectedProfile || !slug || !provider) {
      return;
    }

    let cancelled = false;
    movieApi.checkFavorite(slug, provider)
      .then((res) => {
        if (cancelled) return;
        if (res.data?.success && res.data?.data?.isFavorited) {
          setIsSaved(true);
          setFavoriteId(res.data.data.favoriteId || null);
        } else {
          setIsSaved(false);
          setFavoriteId(null);
        }
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to check favorite status', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, selectedProfile, slug, provider]);

  const handleSaveMovie = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated || !selectedProfile) {
      navigate(getPath('login'));
      return;
    }

    setSaveLoading(true);
    try {
      if (isSaved) {
        await movieApi.removeFavorite(favoriteId || slug);
        setIsSaved(false);
        setFavoriteId(null);
      } else {
        const res = await movieApi.addFavorite(slug, provider);
        setIsSaved(true);
        if (res.data?.data?.id) setFavoriteId(res.data.data.id);
      }
    } catch (err) {
      console.error('Lỗi khi lưu/bỏ lưu phim:', err);
    } finally {
      setSaveLoading(false);
    }
  }, [authLoading, isAuthenticated, selectedProfile, navigate, isSaved, favoriteId, slug, provider]);

  return { isSaved, saveLoading, handleSaveMovie };
}
