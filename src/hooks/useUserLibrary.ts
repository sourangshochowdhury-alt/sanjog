import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'sanjog_favorites_v1';
const RECENT_KEY = 'sanjog_recent_videos_v1';
const MAX_RECENT = 6;

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function useUserLibrary() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readIdList(FAVORITES_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => readIdList(RECENT_KEY));

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
    } catch {
      // Ignore storage errors
    }
  }, [recentIds]);

  const toggleFavorite = useCallback((videoId: string): boolean => {
    let isNowFavorite = false;
    setFavoriteIds((prev) => {
      if (prev.includes(videoId)) {
        isNowFavorite = false;
        return prev.filter((id) => id !== videoId);
      }
      isNowFavorite = true;
      return [videoId, ...prev];
    });
    return isNowFavorite;
  }, []);

  const recordWatched = useCallback((videoId: string) => {
    setRecentIds((prev) => [videoId, ...prev.filter((id) => id !== videoId)].slice(0, MAX_RECENT));
  }, []);

  const isFavorite = useCallback(
    (videoId: string) => favoriteIds.includes(videoId),
    [favoriteIds],
  );

  return {
    favoriteIds,
    recentIds,
    isFavorite,
    toggleFavorite,
    recordWatched,
  };
}
