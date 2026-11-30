import { LESSON_CATEGORIES, LESSON_CATEGORY_MAP, LESSONS } from '../data/lessons';
import type { LessonCategoryId, LessonDomainFilter, LessonItem } from '../types/sanjog';
import { normalizeUtterance } from './intentParser';

export interface SearchLessonsOptions {
  query?: string;
  categoryId?: LessonCategoryId;
  filter?: LessonDomainFilter;
}

export function searchLessons({
  query,
  categoryId,
  filter = 'all',
}: SearchLessonsOptions): LessonItem[] {
  let pool = LESSONS;

  if (categoryId) {
    pool = pool.filter((lesson) => lesson.categoryId === categoryId);
  }

  if (filter === 'beginner' || filter === 'intermediate') {
    pool = pool.filter((lesson) => lesson.level === filter);
  } else if (filter !== 'all') {
    pool = pool.filter((lesson) => LESSON_CATEGORY_MAP[lesson.categoryId]?.domain === filter);
  }

  const normalizedQuery = query ? normalizeUtterance(query) : '';
  if (!normalizedQuery) {
    // Recommend beginner lessons first
    return [...pool].sort((a, b) => {
      if (a.level === b.level) return 0;
      return a.level === 'beginner' ? -1 : 1;
    });
  }

  const tokens = normalizedQuery.split(' ').filter((token) => token.length >= 2);

  const scored = pool
    .map((lesson) => {
      let score = 0;
      const cat = LESSON_CATEGORY_MAP[lesson.categoryId];

      const fields = [
        { text: normalizeUtterance(lesson.titleBn), weight: 32 },
        { text: normalizeUtterance(lesson.titleEn), weight: 28 },
        { text: normalizeUtterance(lesson.introBn), weight: 16 },
        { text: normalizeUtterance(lesson.introEn), weight: 14 },
        ...lesson.keywordsBn.map((kw) => ({ text: normalizeUtterance(kw), weight: 26 })),
        ...lesson.keywordsEn.map((kw) => ({ text: normalizeUtterance(kw), weight: 24 })),
        ...lesson.aliases.map((al) => ({ text: normalizeUtterance(al), weight: 30 })),
        ...(cat
          ? [
              { text: normalizeUtterance(cat.titleBn), weight: 20 },
              { text: normalizeUtterance(cat.titleEn), weight: 18 },
              ...cat.keywords.map((kw) => ({ text: normalizeUtterance(kw), weight: 20 })),
            ]
          : []),
      ];

      for (const field of fields) {
        if (!field.text) continue;
        if (field.text.includes(normalizedQuery)) {
          score += field.weight;
        } else {
          for (const token of tokens) {
            if (field.text.includes(token)) {
              score += Math.round(field.weight * 0.6);
            }
          }
        }
      }

      return { lesson, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.lesson);
}

export function detectLessonCategory(normalized: string): LessonCategoryId | undefined {
  let best: { id: LessonCategoryId; weight: number } | null = null;
  for (const cat of LESSON_CATEGORIES) {
    for (const kw of cat.keywords) {
      const normKw = normalizeUtterance(kw);
      if (normKw && normalized.includes(normKw)) {
        if (!best || normKw.length > best.weight) {
          best = { id: cat.id, weight: normKw.length };
        }
      }
    }
  }
  return best?.id;
}
