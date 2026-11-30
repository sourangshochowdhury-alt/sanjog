import { useCallback, useEffect, useState } from 'react';

const SAVED_LESSONS_KEY = 'sanjog_saved_lessons_v1';
const COMPLETED_LESSONS_KEY = 'sanjog_completed_lessons_v1';
const LAST_LESSON_KEY = 'sanjog_last_lesson_v1';

function readStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readString(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw && raw.trim() ? raw.trim() : null;
  } catch {
    return null;
  }
}

export function useLearningProgress() {
  const [savedLessonIds, setSavedLessonIds] = useState<string[]>(() =>
    readStringArray(SAVED_LESSONS_KEY),
  );
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(() =>
    readStringArray(COMPLETED_LESSONS_KEY),
  );
  const [lastLessonId, setLastLessonId] = useState<string | null>(() =>
    readString(LAST_LESSON_KEY),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_LESSONS_KEY, JSON.stringify(savedLessonIds));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [savedLessonIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPLETED_LESSONS_KEY, JSON.stringify(completedLessonIds));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [completedLessonIds]);

  useEffect(() => {
    try {
      if (lastLessonId) {
        window.localStorage.setItem(LAST_LESSON_KEY, lastLessonId);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [lastLessonId]);

  const toggleSaveLesson = useCallback((lessonId: string) => {
    setSavedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [lessonId, ...prev],
    );
  }, []);

  const toggleCompleteLesson = useCallback((lessonId: string) => {
    setCompletedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [lessonId, ...prev],
    );
  }, []);

  const recordOpenedLesson = useCallback((lessonId: string) => {
    setLastLessonId(lessonId);
  }, []);

  const isLessonSaved = useCallback(
    (lessonId: string) => savedLessonIds.includes(lessonId),
    [savedLessonIds],
  );

  const isLessonCompleted = useCallback(
    (lessonId: string) => completedLessonIds.includes(lessonId),
    [completedLessonIds],
  );

  return {
    savedLessonIds,
    completedLessonIds,
    lastLessonId,
    isLessonSaved,
    isLessonCompleted,
    toggleSaveLesson,
    toggleCompleteLesson,
    recordOpenedLesson,
  };
}
