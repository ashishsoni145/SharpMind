'use client';

import { useCallback, useEffect, useState } from 'react';
import { readCookieConsent } from '@/lib/cookie-consent';
import { formatDateKey } from './home-courses';

export interface LearningProgressState {
  completedLessonIds: string[];
  totalXp: number;
  dailyXpByDate: Record<string, number>;
  activeDates: string[];
  currentStreak: number;
  bestStreak: number;
  lastCourseId: string;
}

const DEFAULT_PROGRESS: LearningProgressState = {
  completedLessonIds: [],
  totalXp: 0,
  dailyXpByDate: {},
  activeDates: [],
  currentStreak: 0,
  bestStreak: 0,
  lastCourseId: 'calculus',
};

function computeStreaks(activeDates: string[]): { current: number; best: number } {
  if (activeDates.length === 0) return { current: 0, best: 0 };
  const uniqueSorted = Array.from(new Set(activeDates)).sort();
  let best = 1;
  let run = 1;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const prev = new Date(`${uniqueSorted[i - 1]}T00:00:00`);
    const curr = new Date(`${uniqueSorted[i]}T00:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }

  const todayKey = formatDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = formatDateKey(yesterday);
  const set = new Set(uniqueSorted);

  let current = 0;
  let cursor: Date | null = null;
  if (set.has(todayKey)) cursor = new Date();
  else if (set.has(yesterdayKey)) cursor = yesterday;

  while (cursor && set.has(formatDateKey(cursor))) {
    current += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 1);
  }

  return { current, best: Math.max(best, current) };
}

export function useLearningProgress(userId?: string | null) {
  const storageKey = `sharpmind_home_progress_v1_${userId || 'guest'}`;
  const [progress, setProgress] = useState<LearningProgressState>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const consent = readCookieConsent();
      if (consent?.functional === false) {
        setProgress(DEFAULT_PROGRESS);
        setHydrated(true);
        return;
      }
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LearningProgressState>;
        const activeDates = Array.isArray(parsed.activeDates) ? parsed.activeDates : [];
        const streaks = computeStreaks(activeDates);
        setProgress({
          completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
          totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
          dailyXpByDate: parsed.dailyXpByDate && typeof parsed.dailyXpByDate === 'object' ? parsed.dailyXpByDate : {},
          activeDates,
          currentStreak: streaks.current,
          bestStreak: Math.max(typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0, streaks.best),
          lastCourseId: typeof parsed.lastCourseId === 'string' ? parsed.lastCourseId : 'calculus',
        });
      } else {
        setProgress(DEFAULT_PROGRESS);
      }
    } catch {
      // Ignore storage failures
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  const persist = useCallback(
    (next: LearningProgressState) => {
      try {
        const consent = readCookieConsent();
        if (consent?.functional !== false) {
          localStorage.setItem(storageKey, JSON.stringify(next));
        }
      } catch {
        // Ignore storage failures
      }
    },
    [storageKey]
  );

  const selectCourse = useCallback(
    (courseId: string) => {
      setProgress((prev) => {
        if (prev.lastCourseId === courseId) return prev;
        const next = { ...prev, lastCourseId: courseId };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const completeLesson = useCallback(
    (courseId: string, lessonId: string, xpEarned: number) => {
      const todayKey = formatDateKey(new Date());
      setProgress((prev) => {
        const alreadyDone = prev.completedLessonIds.includes(lessonId);
        const awarded = alreadyDone ? Math.round(xpEarned * 0.25) : xpEarned;
        const activeDates = prev.activeDates.includes(todayKey)
          ? prev.activeDates
          : [...prev.activeDates, todayKey];
        const streaks = computeStreaks(activeDates);
        const next: LearningProgressState = {
          completedLessonIds: alreadyDone ? prev.completedLessonIds : [...prev.completedLessonIds, lessonId],
          totalXp: prev.totalXp + awarded,
          dailyXpByDate: {
            ...prev.dailyXpByDate,
            [todayKey]: (prev.dailyXpByDate[todayKey] || 0) + awarded,
          },
          activeDates,
          currentStreak: streaks.current,
          bestStreak: Math.max(prev.bestStreak, streaks.best),
          lastCourseId: courseId,
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const todayKey = formatDateKey(new Date());
  const todayXp = progress.dailyXpByDate[todayKey] || 0;

  return {
    progress,
    todayXp,
    hydrated,
    selectCourse,
    completeLesson,
  };
}
