import { CATEGORY_MAP } from '../data/categories';
import { VIDEOS } from '../data/videos';
import type { CategoryId, VideoItem } from '../types/sanjog';
import { normalizeUtterance } from './intentParser';

export interface SearchVideosOptions {
  category?: CategoryId;
  query?: string;
}

export function searchVideos({ category, query }: SearchVideosOptions): VideoItem[] {
  const normalizedQuery = query ? normalizeUtterance(query) : '';

  // Direct category selection returns all videos in that category first
  if (category && (!normalizedQuery || normalizedQuery === normalizeUtterance(CATEGORY_MAP[category]?.labelBn ?? '') || normalizedQuery === normalizeUtterance(CATEGORY_MAP[category]?.labelEn ?? ''))) {
    return VIDEOS.filter((video) => video.category === category);
  }

  if (!normalizedQuery && !category) {
    return VIDEOS;
  }

  const tokens = normalizedQuery.split(' ').filter((token) => token.length >= 2);

  const scored = VIDEOS.map((video) => {
    let score = 0;

    if (category && video.category === category) {
      score += 40;
    }

    const catInfo = CATEGORY_MAP[video.category];
    const searchableFields = [
      { text: normalizeUtterance(video.bengaliTitle), weight: 30 },
      { text: normalizeUtterance(video.englishTitle), weight: 25 },
      { text: normalizeUtterance(video.descriptionBn), weight: 12 },
      { text: normalizeUtterance(video.descriptionEn), weight: 10 },
      ...video.aliases.map((alias) => ({ text: normalizeUtterance(alias), weight: 28 })),
      ...(catInfo
        ? [
            { text: normalizeUtterance(catInfo.labelBn), weight: 24 },
            { text: normalizeUtterance(catInfo.labelEn), weight: 20 },
            ...catInfo.keywords.map((kw) => ({ text: normalizeUtterance(kw), weight: 18 })),
          ]
        : []),
    ];

    for (const field of searchableFields) {
      if (!field.text) continue;
      if (normalizedQuery && field.text.includes(normalizedQuery)) {
        score += field.weight;
      } else {
        for (const token of tokens) {
          if (field.text.includes(token)) {
            score += Math.round(field.weight * 0.6);
          }
        }
      }
    }

    return { video, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.video);
}

export function getPopularVideos(): VideoItem[] {
  return VIDEOS.filter((video) => video.popular);
}

export function getAlternativeVideos(excludeId: string, category?: CategoryId): VideoItem[] {
  const others = VIDEOS.filter((video) => video.id !== excludeId);
  if (!category) return others.slice(0, 3);
  const sameCategory = others.filter((video) => video.category === category);
  const remaining = others.filter((video) => video.category !== category);
  return [...sameCategory, ...remaining].slice(0, 3);
}
