import type { LessonCategory, LessonCategoryId, LessonItem } from '../types/sanjog';
import { GROWTH_AND_LIFE_CATEGORIES, GROWTH_AND_LIFE_LESSONS } from './lessonsGrowthAndLife';
import { SAFETY_AND_SOCIAL_CATEGORIES, SAFETY_AND_SOCIAL_LESSONS } from './lessonsSafetyAndSocial';

export const LESSON_CATEGORIES: LessonCategory[] = [
  ...SAFETY_AND_SOCIAL_CATEGORIES,
  ...GROWTH_AND_LIFE_CATEGORIES,
];

export const LESSON_CATEGORY_MAP: Record<LessonCategoryId, LessonCategory> =
  LESSON_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat.id] = cat;
      return acc;
    },
    {} as Record<LessonCategoryId, LessonCategory>,
  );

export const LESSONS: LessonItem[] = [
  ...SAFETY_AND_SOCIAL_LESSONS,
  ...GROWTH_AND_LIFE_LESSONS,
];

export const LESSON_MAP: Record<string, LessonItem> = LESSONS.reduce(
  (acc, lesson) => {
    acc[lesson.id] = lesson;
    return acc;
  },
  {} as Record<string, LessonItem>,
);

export function getLessonById(id: string): LessonItem | undefined {
  return LESSON_MAP[id];
}

export function getLessonsByCategory(categoryId: LessonCategoryId): LessonItem[] {
  return LESSONS.filter((lesson) => lesson.categoryId === categoryId);
}
