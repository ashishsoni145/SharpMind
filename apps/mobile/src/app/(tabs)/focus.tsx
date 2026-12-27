import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  clearBlockedEventsToday,
  fetchBlockedEventsToday,
  fetchTodayAppUsage,
  getBlockerCapability,
  getBlockerPermissions,
  openBlockerPermissionScreen,
  syncNativeBlockerRules,
  type AppUsageEntry,
  type BlockedEventEntry,
  type BlockerPermissionStatus,
} from '@/lib/focus-blocker';
import { apiRequest } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

type FocusTab = 'timer' | 'blocker' | 'rooms' | 'insights';
type TimerMode = 'pomodoro' | 'countdown' | 'stopwatch';

interface SessionLog {
  id: string;
  subject: string;
  mins: number;
  strict: boolean;
  dateKey: string;
}

interface RuleItem {
  id: string;
  label: string;
  category: string;
  enabled: boolean;
  limitMin: number;
}

interface ScheduleItem {
  id: string;
  title: string;
  windowLabel: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  enabled: boolean;
}

const SUBJECTS = ['Physics', 'Chemistry', 'Math', 'Biology', 'Revision', 'Mock'];
const POMO_PRESETS = [
  { id: '25', label: '25 / 5', mins: 25 },
  { id: '50', label: '50 / 10', mins: 50 },
  { id: '90', label: '90 / 20', mins: 90 },
];
const COUNTDOWN_PRESETS = [15, 30, 45, 60, 120];
const LIMIT_STEPS = [0, 10, 15, 20, 30, 60];

const INITIAL_RULES: RuleItem[] = [
  { id: 'ig-reels', label: 'Instagram Reels', category: 'Short-form', enabled: true, limitMin: 15 },
  { id: 'yt-shorts', label: 'YouTube Shorts', category: 'Short-form', enabled: true, limitMin: 20 },
  { id: 'snap', label: 'Snapchat Spotlight', category: 'Short-form', enabled: true, limitMin: 10 },
  { id: 'fb', label: 'Facebook Reels', category: 'Short-form', enabled: false, limitMin: 15 },
  { id: 'x', label: 'X / Twitter', category: 'Social', enabled: true, limitMin: 20 },
  { id: 'reddit', label: 'Reddit', category: 'Social', enabled: true, limitMin: 15 },
  { id: 'discord', label: 'Discord', category: 'Apps', enabled: false, limitMin: 30 },
  { id: 'games', label: 'Mobile Games', category: 'Apps', enabled: true, limitMin: 30 },
];

const INITIAL_SCHEDULES: ScheduleItem[] = [
  { id: 'morning', title: 'Morning Deep Work', windowLabel: '06:00 – 09:00', startHour: 6, startMinute: 0, endHour: 9, endMinute: 0, enabled: true },
  { id: 'evening', title: 'Evening Revision Lock', windowLabel: '18:00 – 21:00', startHour: 18, startMinute: 0, endHour: 21, endMinute: 0, enabled: false },
  { id: 'night', title: 'No-Reels Sleep Guard', windowLabel: '22:30 – 06:00', startHour: 22, startMinute: 30, endHour: 6, endMinute: 0, enabled: true },
];

const ROOMS = [
  { id: 'jee-deep', name: 'JEE Deep Focus', tag: '50 / 10', desc: 'Silent problem solving room.' },
  { id: 'board-sprint', name: 'CBSE Board Sprint', tag: '25 / 5', desc: 'Quick NCERT & PYQ sprints.' },
  { id: 'night-owls', name: 'Night Owls Library', tag: '45 / 15', desc: 'Calm late-evening study.' },
  { id: 'silent-mock', name: 'Zero-Distraction Mock Hall', tag: '180 min', desc: 'Full exam simulation hall.' },
];

const STORAGE_KEY = 'sharpmind_mobile_focus_v2';

function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function dateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeStreak(sessions: SessionLog[]) {
  const set = new Set(sessions.map((s) => s.dateKey));
  if (set.size === 0) return 0;
  let offset = set.has(dateKey(0)) ? 0 : -1;
  let streak = 0;
  while (set.has(dateKey(offset))) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

export default function FocusScreen() {
  const { colors } = useTheme();
  const { session, user, profile } = useAuth();
  const blockerCap = useMemo(() => getBlockerCapability(), []);

  const [tab, setTab] = useState<FocusTab>('timer');
  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [pomoMins, setPomoMins] = useState(25);
  const [countdownMins, setCountdownMins] = useState(45);
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [strict, setStrict] = useState(false);
  const [running, setRunning] = useState(false);
  const [targetEndMs, setTargetEndMs] = useState<number | null>(null);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsed, setElapsed] = useState(0);
  const [guardHits, setGuardHits] = useState(0);
  const [guardBanner, setGuardBanner] = useState('');
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [rules, setRules] = useState<RuleItem[]>(INITIAL_RULES);
  const [schedules, setSchedules] = useState<ScheduleItem[]>(INITIAL_SCHEDULES);
  const [ytStudyMode, setYtStudyMode] = useState(true);
  const [allowedChannels, setAllowedChannels] = useState<string[]>(['Physics Wallah', '3Blue1Brown', 'NCERT Official']);
  const [newChannel, setNewChannel] = useState('');
  const [joinedRoom, setJoinedRoom] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState('');
  const [roomCounts, setRoomCounts] = useState<Record<string, number>>({});
  const [syncBadge, setSyncBadge] = useState<'local' | 'synced'>('local');

  // Native Android blocker live state
  const [perms, setPerms] = useState<BlockerPermissionStatus>({
    accessibilityEnabled: false,
    usageStatsEnabled: false,
    overlayEnabled: false,
    notificationsEnabled: false,
  });
  const [usageList, setUsageList] = useState<AppUsageEntry[]>([]);
  const [blockedToday, setBlockedToday] = useState<{ count: number; events: BlockedEventEntry[] }>({ count: 0, events: [] });
  const [showDisclosure, setShowDisclosure] = useState(false);

  const backendSessionIdRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hydrate saved state (including wall-clock running timer)
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const p = JSON.parse(raw);
        if (Array.isArray(p.sessions)) setSessions(p.sessions);
        if (Array.isArray(p.rules)) setRules(p.rules);
        if (Array.isArray(p.schedules)) setSchedules(p.schedules);
        if (typeof p.ytStudyMode === 'boolean') setYtStudyMode(p.ytStudyMode);
        if (Array.isArray(p.allowedChannels)) setAllowedChannels(p.allowedChannels);
        if (p.running && p.targetEndMs && p.targetEndMs > Date.now()) {
          setMode(p.mode || 'pomodoro');
          setSubject(p.subject || SUBJECTS[0]);
          setStrict(Boolean(p.strict));
          setTargetEndMs(p.targetEndMs);
          setRunning(true);
          setSecondsLeft(Math.ceil((p.targetEndMs - Date.now()) / 1000));
        }
      })
      .catch(() => {});
  }, []);

  const persist = useCallback(
    (
      nextSessions: SessionLog[],
      nextRules: RuleItem[],
      nextSchedules: ScheduleItem[],
      nextYt: boolean,
      nextChannels: string[],
      extra?: { running?: boolean; targetEndMs?: number | null; mode?: TimerMode; subject?: string; strict?: boolean }
    ) => {
      AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          sessions: nextSessions,
          rules: nextRules,
          schedules: nextSchedules,
          ytStudyMode: nextYt,
          allowedChannels: nextChannels,
          running: extra?.running ?? running,
          targetEndMs: extra?.targetEndMs ?? targetEndMs,
          mode: extra?.mode ?? mode,
          subject: extra?.subject ?? subject,
          strict: extra?.strict ?? strict,
        })
      ).catch(() => {});
    },
    [running, targetEndMs, mode, subject, strict]
  );

  // Sync blocker config to native Android AccessibilityService
  const pushToNative = useCallback(
    async (
      nextRules = rules,
      nextSchedules = schedules,
      nextYt = ytStudyMode,
      nextChannels = allowedChannels,
      nextStrict = strict,
      activeUntil = running ? targetEndMs || Date.now() + 25 * 60_000 : 0
    ) => {
      await syncNativeBlockerRules({
        rules: nextRules.map((r) => ({ id: r.id, label: r.label, enabled: r.enabled, dailyLimitMin: r.limitMin })),
        youtubeStudyMode: nextYt,
        allowedYtChannels: nextChannels,
        schedules: nextSchedules.map((s) => ({
          id: s.id,
          startHour: s.startHour,
          startMinute: s.startMinute,
          endHour: s.endHour,
          endMinute: s.endMinute,
          enabled: s.enabled,
        })),
        strictMode: nextStrict,
        sessionActiveUntilMs: activeUntil,
      });
    },
    [rules, schedules, ytStudyMode, allowedChannels, strict, running, targetEndMs]
  );

  const refreshNativeTelemetry = useCallback(async () => {
    if (!blockerCap.supportsOsBlocking) return;
    const [p, u, b] = await Promise.all([
      getBlockerPermissions(),
      fetchTodayAppUsage(),
      fetchBlockedEventsToday(),
    ]);
    setPerms(p);
    setUsageList(u);
    setBlockedToday(b);
  }, [blockerCap.supportsOsBlocking]);

  useEffect(() => {
    void refreshNativeTelemetry();
    void pushToNative();
  }, [blockerCap.supportsOsBlocking, refreshNativeTelemetry, pushToNative]);

  // Refresh native permissions / blocked count & recalc wall-clock timer when returning from background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && running) {
        setGuardHits((h) => h + 1);
        setGuardBanner('Focus Guard: You left SharpMind during an active session.');
      }
      if (state === 'active') {
        void refreshNativeTelemetry();
        if (running && mode !== 'stopwatch' && targetEndMs) {
          setSecondsLeft(Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000)));
        }
        if (running && mode === 'stopwatch' && startedAtMs) {
          setElapsed(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
        }
      }
    });
    return () => sub.remove();
  }, [running, mode, targetEndMs, startedAtMs, refreshNativeTelemetry]);

  // Real Supabase Realtime Presence shared with SharpMind Desktop (`sharpmind:focus-rooms:presence`)
  useEffect(() => {
    if (!supabase) return;
    const key = user?.id || `mobile-guest-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase.channel('sharpmind:focus-rooms:presence', {
      config: { presence: { key } },
    });
    const updateCounts = () => {
      const state = channel.presenceState<{ room?: string }>();
      const counts: Record<string, number> = {};
      Object.values(state).forEach((entries) => {
        const latest = entries[0];
        if (latest?.room && latest.room !== 'lobby') {
          counts[latest.room] = (counts[latest.room] || 0) + 1;
        }
      });
      setRoomCounts(counts);
    };
    channel
      .on('presence', { event: 'sync' }, updateCounts)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            room: joinedRoom || 'lobby',
            name: profile.fullName || 'Student',
            studying: running,
            subject,
          });
        }
      });
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [joinedRoom, user?.id, profile.fullName, running, subject]);

  const logCompletedSession = useCallback(
    (mins: number) => {
      const entry: SessionLog = {
        id: `mfs-${Date.now()}`,
        subject,
        mins: Math.max(1, Math.round(mins)),
        strict,
        dateKey: dateKey(0),
      };
      setSessions((current) => {
        const next = [entry, ...current].slice(0, 200);
        persist(next, rules, schedules, ytStudyMode, allowedChannels, { running: false, targetEndMs: null });
        return next;
      });
      const bid = backendSessionIdRef.current;
      backendSessionIdRef.current = null;
      if (bid && session?.access_token) {
        apiRequest(`/focus/sessions/${bid}/complete`, {
          method: 'POST',
          token: session.access_token,
          body: {
            actualDurationSeconds: Math.max(60, Math.round(mins * 60)),
            reflection: { productivityScore: strict ? 5 : 4, completedObjective: true },
          },
        })
          .then(() => setSyncBadge('synced'))
          .catch(() => setSyncBadge('local'));
      }
    },
    [subject, strict, rules, schedules, ytStudyMode, allowedChannels, persist, session?.access_token]
  );

  // Wall-clock accurate interval
  useEffect(() => {
    if (!running) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsed(startedAtMs ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)) : 0);
      } else if (targetEndMs) {
        const rem = Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000));
        setSecondsLeft(rem);
      }
    }, 500);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [running, mode, targetEndMs, startedAtMs]);

  // Complete session cleanly outside interval setter
  useEffect(() => {
    if (!running || mode === 'stopwatch' || secondsLeft > 0) return;
    const mins = mode === 'pomodoro' ? pomoMins : countdownMins;
    setRunning(false);
    setTargetEndMs(null);
    setSecondsLeft(mins * 60);
    logCompletedSession(mins);
    void pushToNative(rules, schedules, ytStudyMode, allowedChannels, strict, 0);
  }, [running, mode, secondsLeft, pomoMins, countdownMins, logCompletedSession, pushToNative, rules, schedules, ytStudyMode, allowedChannels, strict]);

  const handleToggleRun = () => {
    if (running) {
      setRunning(false);
      setTargetEndMs(null);
      persist(sessions, rules, schedules, ytStudyMode, allowedChannels, { running: false, targetEndMs: null });
      void pushToNative(rules, schedules, ytStudyMode, allowedChannels, strict, 0);
      return;
    }
    setGuardBanner('');
    const now = Date.now();
    if (mode === 'stopwatch') {
      setStartedAtMs(now - elapsed * 1000);
      setRunning(true);
      void pushToNative(rules, schedules, ytStudyMode, allowedChannels, strict, now + 3 * 60 * 60_000);
    } else {
      const target = now + secondsLeft * 1000;
      setTargetEndMs(target);
      setRunning(true);
      persist(sessions, rules, schedules, ytStudyMode, allowedChannels, { running: true, targetEndMs: target });
      void pushToNative(rules, schedules, ytStudyMode, allowedChannels, strict, target);
    }
    if (session?.access_token && !backendSessionIdRef.current) {
      const dur = mode === 'pomodoro' ? pomoMins : mode === 'countdown' ? countdownMins : 45;
      apiRequest<{ id: string }>('/focus/sessions', {
        method: 'POST',
        token: session.access_token,
        body: {
          objective: `${subject} ${mode} focus session`,
          targetDurationMinutes: Math.max(5, Math.min(180, dur)),
          subjectId: subject.toLowerCase(),
        },
      })
        .then((res) => {
          backendSessionIdRef.current = res.id;
          setSyncBadge('synced');
        })
        .catch(() => setSyncBadge('local'));
    }
  };

  const insights = useMemo(() => {
    const totalMin = sessions.reduce((s, x) => s + x.mins, 0);
    const todayMin = sessions.filter((x) => x.dateKey === dateKey(0)).reduce((s, x) => s + x.mins, 0);
    const strictPct = sessions.length ? Math.round((sessions.filter((x) => x.strict).length / sessions.length) * 100) : 0;
    const streak = computeStreak(sessions);
    const bySubject: Record<string, number> = {};
    for (const s of sessions) bySubject[s.subject] = (bySubject[s.subject] || 0) + s.mins;
    const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const week = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - i));
      const dk = dateKey(-(6 - i));
      const mins = sessions.filter((s) => s.dateKey === dk).reduce((a, s) => a + s.mins, 0);
      return { dk, label: labels[dt.getDay()], mins };
    });
    const maxWeek = Math.max(60, ...week.map((w) => w.mins));
    return { totalMin, todayMin, strictPct, streak, bySubject, week, maxWeek };
  }, [sessions]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.switchRow}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>REGAIN-STYLE FOCUS SUITE</Text>
            <Text style={[styles.title, { color: colors.text }]}>Focus</Text>
          </View>
          <View style={[styles.statusChip, { borderColor: blockerCap.supportsOsBlocking ? colors.accent : colors.border, backgroundColor: colors.surface }]}>
            <Text style={{ color: blockerCap.supportsOsBlocking ? colors.accent : colors.textMuted, fontSize: 10, fontWeight: '800' }}>
              {blockerCap.supportsOsBlocking ? 'NATIVE SHIELD' : 'PREVIEW'} · {syncBadge.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={[styles.tabRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {([
            ['timer', 'Timer'],
            ['blocker', 'Blocker'],
            ['rooms', 'Rooms'],
            ['insights', 'Insights'],
          ] as const).map(([id, label]) => (
            <Pressable
              key={id}
              onPress={() => setTab(id)}
              style={[styles.tabBtn, tab === id ? { backgroundColor: colors.accent } : null]}
            >
              <Text style={{ color: tab === id ? '#090909' : colors.textMuted, fontWeight: '800', fontSize: 12 }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'timer' && (
          <View style={{ gap: 14 }}>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center' }]}>
              <View style={styles.chipRow}>
                {(['pomodoro', 'countdown', 'stopwatch'] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => {
                      if (running) return;
                      setMode(m);
                      setElapsed(0);
                      setSecondsLeft(m === 'pomodoro' ? pomoMins * 60 : m === 'countdown' ? countdownMins * 60 : 0);
                    }}
                    style={[
                      styles.chip,
                      {
                        borderColor: mode === m ? colors.accent : colors.border,
                        backgroundColor: mode === m ? colors.accentSoft : colors.surfaceAlt,
                      },
                    ]}
                  >
                    <Text style={{ color: mode === m ? colors.accent : colors.textMuted, fontWeight: '700', fontSize: 12, textTransform: 'capitalize' }}>
                      {m}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {!running && mode === 'pomodoro' && (
                <View style={styles.chipRow}>
                  {POMO_PRESETS.map((p) => (
                    <Pressable
                      key={p.id}
                      onPress={() => { setPomoMins(p.mins); setSecondsLeft(p.mins * 60); }}
                      style={[styles.chip, { borderColor: pomoMins === p.mins ? colors.primaryBg : colors.border, backgroundColor: colors.surfaceAlt }]}
                    >
                      <Text style={{ color: pomoMins === p.mins ? colors.text : colors.textMuted, fontWeight: '700', fontSize: 11 }}>{p.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {!running && mode === 'countdown' && (
                <View style={[styles.chipRow, { flexWrap: 'wrap', justifyContent: 'center' }]}>
                  {COUNTDOWN_PRESETS.map((m) => (
                    <Pressable
                      key={m}
                      onPress={() => { setCountdownMins(m); setSecondsLeft(m * 60); }}
                      style={[styles.chip, { borderColor: countdownMins === m ? colors.primaryBg : colors.border, backgroundColor: colors.surfaceAlt }]}
                    >
                      <Text style={{ color: countdownMins === m ? colors.text : colors.textMuted, fontWeight: '700', fontSize: 11 }}>{m}m</Text>
                    </Pressable>
                  ))}
                </View>
              )}

              <Text style={[styles.clock, { color: colors.text }]}>
                {mode === 'stopwatch' ? fmtClock(elapsed) : fmtClock(secondsLeft)}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                {running ? `Locked in · ${subject}` : `Ready · ${subject}`}
                {strict ? ' · Strict ON' : ''}
              </Text>

              {guardBanner ? (
                <Text style={{ color: colors.warning, fontSize: 12, textAlign: 'center' }}>
                  {guardBanner} ({guardHits})
                </Text>
              ) : null}

              <View style={styles.chipRow}>
                <Pressable onPress={handleToggleRun} style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: '#090909', fontWeight: '800', fontSize: 15 }}>
                    {running ? 'Pause' : 'Start Focus'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (mode === 'stopwatch' && elapsed >= 60) logCompletedSession(elapsed / 60);
                    setRunning(false);
                    setTargetEndMs(null);
                    setStartedAtMs(null);
                    setElapsed(0);
                    setSecondsLeft(mode === 'pomodoro' ? pomoMins * 60 : mode === 'countdown' ? countdownMins * 60 : 0);
                    void pushToNative(rules, schedules, ytStudyMode, allowedChannels, strict, 0);
                  }}
                  style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                >
                  <Text style={{ color: colors.text, fontWeight: '700' }}>
                    {mode === 'stopwatch' && elapsed >= 60 ? 'Stop & Save' : 'Reset'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Subject Tag</Text>
              <View style={[styles.chipRow, { flexWrap: 'wrap' }]}>
                {SUBJECTS.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setSubject(s)}
                    style={[
                      styles.chip,
                      {
                        borderColor: subject === s ? colors.primaryBg : colors.border,
                        backgroundColor: subject === s ? colors.primaryBg : colors.surfaceAlt,
                      },
                    ]}
                  >
                    <Text style={{ color: subject === s ? colors.primaryFg : colors.textMuted, fontWeight: '700', fontSize: 12 }}>
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>Strict Mode</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>Blocks distracting apps during sessions &amp; logs background exits</Text>
                </View>
                <Switch
                  value={strict}
                  onValueChange={(v) => {
                    setStrict(v);
                    void pushToNative(rules, schedules, ytStudyMode, allowedChannels, v);
                  }}
                  trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
                  thumbColor="#ffffff"
                  ios_backgroundColor={colors.surfaceAlt}
                />
              </View>
            </View>
          </View>
        )}

        {tab === 'blocker' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.noteBox, { borderColor: blockerCap.supportsOsBlocking ? colors.accent : colors.sky, backgroundColor: blockerCap.supportsOsBlocking ? colors.accentSoft : `${colors.sky}18` }]}>
              <Text style={{ color: blockerCap.supportsOsBlocking ? colors.accent : colors.sky, fontWeight: '800', fontSize: 11, letterSpacing: 0.7 }}>
                {blockerCap.platformLabel.toUpperCase()}
              </Text>
              <Text style={{ color: colors.text, fontSize: 12, lineHeight: 18, marginTop: 4 }}>{blockerCap.reason}</Text>
            </View>

            {/* Native Android Permission Setup Checklist */}
            {blockerCap.supportsOsBlocking ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>Android Blocker Permissions</Text>
                {[
                  { label: 'Accessibility Service (Reels/Shorts Detection)', ok: perms.accessibilityEnabled, onPress: () => setShowDisclosure(true) },
                  { label: 'Usage Access (Real Daily App Limits)', ok: perms.usageStatsEnabled, onPress: () => void openBlockerPermissionScreen('usage') },
                  { label: 'Display Over Other Apps (Block Shield)', ok: perms.overlayEnabled, onPress: () => void openBlockerPermissionScreen('overlay') },
                  { label: 'Notifications', ok: perms.notificationsEnabled, onPress: () => void openBlockerPermissionScreen('notifications') },
                ].map((item) => (
                  <View key={item.label} style={styles.switchRow}>
                    <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>
                      {item.ok ? '✅ ' : '⚠️ '} {item.label}
                    </Text>
                    <Pressable
                      onPress={item.onPress}
                      style={[styles.chip, { borderColor: item.ok ? colors.accent : colors.warning, backgroundColor: colors.surfaceAlt }]}
                    >
                      <Text style={{ color: item.ok ? colors.accent : colors.warning, fontWeight: '800', fontSize: 11 }}>
                        {item.ok ? 'Enabled' : 'Enable'}
                      </Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            {/* YouTube Study Mode + Allowlist */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>YouTube Study Mode</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>Blocks Shorts &amp; allows only study channels during sessions.</Text>
                </View>
                <Switch
                  value={ytStudyMode}
                  onValueChange={(v) => {
                    setYtStudyMode(v);
                    persist(sessions, rules, schedules, v, allowedChannels);
                    void pushToNative(rules, schedules, v, allowedChannels);
                  }}
                  trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
                  thumbColor="#ffffff"
                  ios_backgroundColor={colors.surfaceAlt}
                />
              </View>
              <View style={[styles.chipRow, { flexWrap: 'wrap' }]}>
                {allowedChannels.map((ch) => (
                  <Pressable
                    key={ch}
                    onPress={() => {
                      const next = allowedChannels.filter((c) => c !== ch);
                      setAllowedChannels(next);
                      persist(sessions, rules, schedules, ytStudyMode, next);
                      void pushToNative(rules, schedules, ytStudyMode, next);
                    }}
                    style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                  >
                    <Text style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>{ch} ×</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  placeholder="Add channel (e.g. Khan Academy)"
                  placeholderTextColor={colors.textMuted}
                  value={newChannel}
                  onChangeText={setNewChannel}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                />
                <Pressable
                  onPress={() => {
                    const name = newChannel.trim();
                    if (!name) return;
                    const next = allowedChannels.includes(name) ? allowedChannels : [...allowedChannels, name];
                    setAllowedChannels(next);
                    setNewChannel('');
                    persist(sessions, rules, schedules, ytStudyMode, next);
                    void pushToNative(rules, schedules, ytStudyMode, next);
                  }}
                  style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.primaryBg }]}
                >
                  <Text style={{ color: colors.primaryFg, fontWeight: '800' }}>Add</Text>
                </Pressable>
              </View>
            </View>

            {/* Reels, Shorts & App Limit Rules */}
            {rules.map((rule) => {
              const liveUsed = usageList.find((u) => u.ruleId === rule.id)?.usedMinutesToday || 0;
              return (
                <View key={rule.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.warning, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>
                        {rule.category.toUpperCase()} · {rule.limitMin === 0 ? 'FULL BLOCK' : `${rule.limitMin}m/day`}
                        {liveUsed > 0 ? ` · ${liveUsed}m used today` : ''}
                      </Text>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{rule.label}</Text>
                    </View>
                    <Switch
                      value={rule.enabled}
                      onValueChange={() => {
                        const next = rules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r));
                        setRules(next);
                        persist(sessions, next, schedules, ytStudyMode, allowedChannels);
                        void pushToNative(next, schedules, ytStudyMode, allowedChannels);
                      }}
                      trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
                      thumbColor="#ffffff"
                      ios_backgroundColor={colors.surfaceAlt}
                    />
                  </View>
                  <View style={[styles.chipRow, { flexWrap: 'wrap' }]}>
                    {LIMIT_STEPS.map((lim) => (
                      <Pressable
                        key={lim}
                        onPress={() => {
                          const next = rules.map((r) => (r.id === rule.id ? { ...r, limitMin: lim } : r));
                          setRules(next);
                          persist(sessions, next, schedules, ytStudyMode, allowedChannels);
                          void pushToNative(next, schedules, ytStudyMode, allowedChannels);
                        }}
                        style={[
                          styles.limitPill,
                          {
                            borderColor: rule.limitMin === lim ? colors.accent : colors.border,
                            backgroundColor: rule.limitMin === lim ? colors.accentSoft : colors.surfaceAlt,
                          },
                        ]}
                      >
                        <Text style={{ color: rule.limitMin === lim ? colors.accent : colors.textMuted, fontSize: 11, fontWeight: '700' }}>
                          {lim === 0 ? 'Block' : `${lim}m`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}

            {/* Smart Schedules */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Smart Focus Schedules</Text>
              {schedules.map((sch) => (
                <View key={sch.id} style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{sch.title}</Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{sch.windowLabel}</Text>
                  </View>
                  <Switch
                    value={sch.enabled}
                    onValueChange={() => {
                      const next = schedules.map((s) => (s.id === sch.id ? { ...s, enabled: !s.enabled } : s));
                      setSchedules(next);
                      persist(sessions, rules, next, ytStudyMode, allowedChannels);
                      void pushToNative(rules, next, ytStudyMode, allowedChannels);
                    }}
                    trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
                    thumbColor="#ffffff"
                    ios_backgroundColor={colors.surfaceAlt}
                  />
                </View>
              ))}
            </View>

            {/* Real Blocked Events Log (Native Android) */}
            {blockerCap.supportsOsBlocking ? (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.switchRow}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Blocked Today ({blockedToday.count})</Text>
                  {blockedToday.count > 0 ? (
                    <Pressable onPress={async () => { await clearBlockedEventsToday(); await refreshNativeTelemetry(); }}>
                      <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>
                {blockedToday.events.length === 0 ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>Zero distractions blocked yet today.</Text>
                ) : (
                  blockedToday.events.slice(0, 6).map((ev, i) => (
                    <Text key={`${ev.at}-${i}`} style={{ color: colors.textMuted, fontSize: 12 }}>
                      • <Text style={{ color: colors.text, fontWeight: '700' }}>{ev.label}</Text> — {ev.reason}
                    </Text>
                  ))
                )}
              </View>
            ) : null}
          </View>
        )}

        {tab === 'rooms' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.noteBox, { borderColor: colors.accent, backgroundColor: colors.accentSoft }]}>
              <Text style={{ color: colors.text, fontSize: 12, lineHeight: 18 }}>
                Live rooms use Supabase Realtime Presence — counts reflect actual students studying right now across SharpMind Desktop and Android.
              </Text>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Join Private Room</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  placeholder="Room code (e.g. JEE2026)"
                  placeholderTextColor={colors.textMuted}
                  value={roomCode}
                  onChangeText={setRoomCode}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                />
                <Pressable
                  onPress={() => {
                    if (!roomCode.trim()) return;
                    setJoinedRoom(`custom:${roomCode.trim().toUpperCase()}`);
                    setRoomCode('');
                  }}
                  style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.primaryBg }]}
                >
                  <Text style={{ color: colors.primaryFg, fontWeight: '800' }}>Join</Text>
                </Pressable>
              </View>
              {joinedRoom?.startsWith('custom:') ? (
                <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>
                  Active: {joinedRoom.slice(7)} ({roomCounts[joinedRoom] || 1} live)
                </Text>
              ) : null}
            </View>

            {ROOMS.map((r) => {
              const active = joinedRoom === r.id;
              return (
                <View
                  key={r.id}
                  style={[
                    styles.card,
                    { backgroundColor: active ? colors.accentSoft : colors.surface, borderColor: active ? colors.accent : colors.border },
                  ]}
                >
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>{r.name}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        {r.tag} · {roomCounts[r.id] || 0} live now · {r.desc}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setJoinedRoom(active ? null : r.id)}
                      style={[styles.chip, { backgroundColor: active ? colors.surface : colors.accent, borderColor: colors.accent }]}
                    >
                      <Text style={{ color: active ? colors.text : '#090909', fontWeight: '800', fontSize: 12 }}>
                        {active ? 'Leave' : 'Join'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'insights' && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.statBig, { color: colors.accent }]}>{insights.todayMin}m</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Today</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.statBig, { color: colors.sky }]}>{(insights.totalMin / 60).toFixed(1)}h</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Total</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.statBig, { color: colors.warning }]}>{insights.streak}d</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Streak</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.statBig, { color: colors.danger }]}>{blockedToday.count}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>Blocked</Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>7-Day Focus Rhythm (min)</Text>
              <View style={styles.weekRow}>
                {insights.week.map((d) => (
                  <View key={d.dk} style={styles.weekCol}>
                    <Text style={{ color: colors.textMuted, fontSize: 10 }}>{d.mins > 0 ? d.mins : ''}</Text>
                    <View style={styles.barWrap}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${Math.max(6, Math.round((d.mins / insights.maxWeek) * 100))}%`,
                            backgroundColor: d.mins > 0 ? colors.accent : colors.surfaceAlt,
                          },
                        ]}
                      />
                    </View>
                    <Text style={{ color: colors.textMuted, fontSize: 11, fontWeight: '700' }}>{d.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Subject Breakdown</Text>
              {Object.keys(insights.bySubject).length === 0 ? (
                <Text style={{ color: colors.textMuted, fontSize: 13 }}>Complete a timer cycle to see subject analytics.</Text>
              ) : (
                Object.entries(insights.bySubject)
                  .sort((a, b) => b[1] - a[1])
                  .map(([sub, mins]) => (
                    <View key={sub} style={styles.switchRow}>
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{sub}</Text>
                      <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>{mins} min</Text>
                    </View>
                  ))
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Google Play Policy Prominent Accessibility Disclosure Modal */}
      <Modal visible={showDisclosure} transparent animationType="fade" onRequestClose={() => setShowDisclosure(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text, fontSize: 18 }]}>Accessibility Service Disclosure</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 20 }}>
              SharpMind Focus Shield uses the Android AccessibilityService API solely to detect when you open Instagram Reels, YouTube Shorts, Snapchat Spotlight, Facebook Reels, or apps you have explicitly limited — so it can redirect you back to studying.
            </Text>
            <Text style={{ color: colors.accent, fontSize: 12, lineHeight: 18, fontWeight: '700' }}>
              100% on-device privacy: SharpMind never reads messages, passwords, or keystrokes, and never sends screen content to any server.
            </Text>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setShowDisclosure(false)}
                style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.surfaceAlt, flex: 1, alignItems: 'center' }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  setShowDisclosure(false);
                  await openBlockerPermissionScreen('accessibility');
                }}
                style={[styles.primaryBtn, { backgroundColor: colors.accent, flex: 1, alignItems: 'center' }]}
              >
                <Text style={{ color: '#090909', fontWeight: '800' }}>Agree &amp; Open</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 14, paddingBottom: 36 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, fontWeight: '800', marginTop: 2 },
  statusChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  tabRow: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  clock: { fontSize: 54, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  chipRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  limitPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  primaryBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  secondaryBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  noteBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  statBox: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 12, alignItems: 'center' },
  statBig: { fontSize: 20, fontWeight: '800' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 120, gap: 8 },
  weekCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  barWrap: { width: '100%', maxWidth: 26, height: 80, justifyContent: 'flex-end', alignItems: 'center' },
  barFill: { width: '100%', borderRadius: 6 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 20 },
  modalCard: { borderWidth: 1, borderRadius: 20, padding: 20, gap: 14 },
});
