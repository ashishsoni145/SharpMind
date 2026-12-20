import type { CourseLesson, CourseTrack, LessonStep } from '../curriculum-types';
import { CALCULUS_TRACK } from './calculus';
import { MOTION_TRACK } from './motion';
import { REACTIONS_TRACK } from './reactions';
import { WAVES_TRACK } from './waves';
import { FORCES_TRACK } from './forces';

export { DAILY_XP_GOAL, DOMAIN_FILTERS, STEP_KIND_LABELS } from '../curriculum-types';
export type {
  AnswerSpec,
  CourseDomain,
  CourseLesson,
  CourseTrack,
  LabConfig,
  LabLiveState,
  LabType,
  LessonStep,
  StepKind,
} from '../curriculum-types';

export const COURSE_TRACKS: CourseTrack[] = [
  CALCULUS_TRACK,
  MOTION_TRACK,
  REACTIONS_TRACK,
  WAVES_TRACK,
  FORCES_TRACK,
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekDays(): { key: string; label: string; isToday: boolean }[] {
  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 6);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start);
    dt.setDate(start.getDate() + i);
    const key = formatDateKey(dt);
    return { key, label: labels[dt.getDay()], isToday: key === formatDateKey(today) };
  });
}

export function getLevelInfo(totalXp: number): {
  level: number;
  title: string;
  pct: number;
  nextThreshold: number;
} {
  const tiers = [
    { min: 0, title: 'Curious Learner' },
    { min: 100, title: 'Pattern Finder' },
    { min: 250, title: 'Problem Solver' },
    { min: 450, title: 'STEM Builder' },
    { min: 700, title: 'First-Principles Thinker' },
    { min: 1050, title: 'SharpMind Master' },
  ];
  let idx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (totalXp >= tiers[i].min) idx = i;
  }
  const curMin = tiers[idx].min;
  const nextMin = tiers[idx + 1]?.min ?? curMin + 400;
  const pct = Math.min(100, Math.round(((totalXp - curMin) / (nextMin - curMin)) * 100));
  return { level: idx + 1, title: tiers[idx].title, pct, nextThreshold: nextMin };
}

export function findStepWithContext(
  stepId: string
): { course: CourseTrack; lesson: CourseLesson; step: LessonStep } | null {
  for (const course of COURSE_TRACKS) {
    for (const lesson of course.lessons) {
      for (const step of lesson.steps) {
        if (step.id === stepId) return { course, lesson, step };
      }
    }
  }
  return null;
}

export function getTrackStats(course: CourseTrack): {
  lessonCount: number;
  stepCount: number;
  labCount: number;
  totalMinutes: number;
} {
  let stepCount = 0;
  let labCount = 0;
  let totalMinutes = 0;
  for (const l of course.lessons) {
    totalMinutes += l.minutes;
    stepCount += l.steps.length;
    labCount += l.steps.filter((s) => Boolean(s.lab)).length;
  }
  return {
    lessonCount: course.lessons.length,
    stepCount,
    labCount,
    totalMinutes,
  };
}
