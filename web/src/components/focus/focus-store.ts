'use client';

export type TimerMode = 'pomodoro' | 'countdown' | 'stopwatch';

export interface FocusSessionLog {
  id: string;
  subject: string;
  mode: TimerMode;
  durationMinutes: number;
  strict: boolean;
  distractionsBlocked: number;
  completedAt: string; // ISO
  dateKey: string; // YYYY-MM-DD
}

export interface BlockerRule {
  id: string;
  label: string;
  category: 'reels' | 'app' | 'web';
  enabled: boolean;
  dailyLimitMin: number;
  usedTodayMin: number;
}

export interface FocusSchedule {
  id: string;
  title: string;
  windowLabel: string;
  daysLabel: string;
  enabled: boolean;
}

export interface StudyRoom {
  id: string;
  name: string;
  tag: string;
  membersOnline: number;
  cycleLabel: string;
  description: string;
}

export interface FocusStoreState {
  sessions: FocusSessionLog[];
  rules: BlockerRule[];
  youtubeStudyMode: boolean;
  allowedYtChannels: string[];
  schedules: FocusSchedule[];
  joinedRoomId: string | null;
  focusGuardEnabled: boolean;
  strictDefault: boolean;
}

export const FOCUS_SUBJECTS = [
  'Physics',
  'Chemistry',
  'Mathematics',
  'Biology',
  'Revision',
  'Mock Test',
] as const;

export const STUDY_ROOMS: StudyRoom[] = [
  {
    id: 'jee-deep',
    name: 'JEE Deep Focus',
    tag: '50 / 10',
    membersOnline: 0,
    cycleLabel: '50 min lock-in',
    description: 'Silent problem-solving room for Physics, Chem & Math drills.',
  },
  {
    id: 'board-sprint',
    name: 'CBSE Board Sprint',
    tag: '25 / 5',
    membersOnline: 0,
    cycleLabel: '25 min Pomodoro',
    description: 'Fast NCERT revision & PYQ step-by-step practice cycles.',
  },
  {
    id: 'night-owls',
    name: 'Night Owls Library',
    tag: '45 / 15',
    membersOnline: 0,
    cycleLabel: '45 min calm focus',
    description: 'Late-evening quiet reading with ambient rain soundscapes.',
  },
  {
    id: 'silent-mock',
    name: 'Zero-Distraction Mock Hall',
    tag: '180 min',
    membersOnline: 0,
    cycleLabel: 'Full exam block',
    description: 'Full-length uninterrupted mock simulation hall.',
  },
];

export const DEFAULT_RULES: BlockerRule[] = [
  { id: 'ig-reels', label: 'Instagram Reels', category: 'reels', enabled: true, dailyLimitMin: 15, usedTodayMin: 0 },
  { id: 'yt-shorts', label: 'YouTube Shorts', category: 'reels', enabled: true, dailyLimitMin: 20, usedTodayMin: 0 },
  { id: 'snap-spot', label: 'Snapchat Spotlight', category: 'reels', enabled: true, dailyLimitMin: 10, usedTodayMin: 0 },
  { id: 'fb-reels', label: 'Facebook Reels', category: 'reels', enabled: false, dailyLimitMin: 15, usedTodayMin: 0 },
  { id: 'x-feed', label: 'X / Twitter Feed', category: 'web', enabled: true, dailyLimitMin: 20, usedTodayMin: 0 },
  { id: 'reddit', label: 'Reddit', category: 'web', enabled: true, dailyLimitMin: 15, usedTodayMin: 0 },
  { id: 'discord', label: 'Discord', category: 'app', enabled: false, dailyLimitMin: 30, usedTodayMin: 0 },
  { id: 'games', label: 'Games & Steam', category: 'app', enabled: true, dailyLimitMin: 30, usedTodayMin: 0 },
];

export const DEFAULT_SCHEDULES: FocusSchedule[] = [
  { id: 'morning', title: 'Morning Deep Work', windowLabel: '06:00 – 09:00', daysLabel: 'Mon – Sat', enabled: true },
  { id: 'evening', title: 'Evening Revision Lock', windowLabel: '18:00 – 21:00', daysLabel: 'Daily', enabled: false },
  { id: 'night', title: 'No-Reels Sleep Guard', windowLabel: '22:30 – 06:00', daysLabel: 'Daily', enabled: true },
];

export const DEFAULT_FOCUS_STATE: FocusStoreState = {
  sessions: [],
  rules: DEFAULT_RULES,
  youtubeStudyMode: true,
  allowedYtChannels: ['Physics Wallah', '3Blue1Brown', 'NCERT Official', 'MIT OpenCourseWare'],
  schedules: DEFAULT_SCHEDULES,
  joinedRoomId: null,
  focusGuardEnabled: true,
  strictDefault: false,
};

export function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadFocusState(userId?: string | null): FocusStoreState {
  if (typeof window === 'undefined') return DEFAULT_FOCUS_STATE;
  try {
    const raw = localStorage.getItem(`sharpmind_focus_v1_${userId || 'guest'}`);
    if (!raw) return DEFAULT_FOCUS_STATE;
    const parsed = JSON.parse(raw) as Partial<FocusStoreState>;
    return {
      ...DEFAULT_FOCUS_STATE,
      ...parsed,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      rules: Array.isArray(parsed.rules) ? parsed.rules : DEFAULT_RULES,
      allowedYtChannels: Array.isArray(parsed.allowedYtChannels)
        ? parsed.allowedYtChannels
        : DEFAULT_FOCUS_STATE.allowedYtChannels,
      schedules: Array.isArray(parsed.schedules) ? parsed.schedules : DEFAULT_SCHEDULES,
    };
  } catch {
    return DEFAULT_FOCUS_STATE;
  }
}

export function saveFocusState(state: FocusStoreState, userId?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`sharpmind_focus_v1_${userId || 'guest'}`, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
}

export function computeFocusStreak(sessions: FocusSessionLog[]): number {
  const set = new Set(sessions.map((s) => s.dateKey));
  if (set.size === 0) return 0;
  const cursor = new Date();
  const todayKey = todayDateKey();
  if (!set.has(todayKey)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!set.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
