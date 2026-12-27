'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { apiClient } from '@/lib/api-client';
import { getSupabaseClient } from '@/lib/supabase/client';
import { GlideTabs, HoldToConfirmButton } from '@/components/ui/interactions';
import { AMBIENT_SOUNDS, focusAudio, type AmbientSoundId } from './focus-audio';
import {
  FOCUS_SUBJECTS,
  STUDY_ROOMS,
  computeFocusStreak,
  loadFocusState,
  saveFocusState,
  todayDateKey,
  type FocusStoreState,
  type TimerMode,
} from './focus-store';
import styles from './FocusSuite.module.css';

type FocusTab = 'timer' | 'blocker' | 'rooms' | 'insights';

const POMODORO_PRESETS = [
  { id: '25-5', label: '25 / 5', focus: 25, brk: 5 },
  { id: '50-10', label: '50 / 10', focus: 50, brk: 10 },
  { id: '90-20', label: '90 / 20', focus: 90, brk: 20 },
];

const COUNTDOWN_PRESETS = [15, 30, 45, 60, 120];

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusSuite() {
  const { user } = useAuth();
  const userId = user?.id;
  const isDesktop = typeof window !== 'undefined' && Boolean(window.sharpMindDesktop?.focus);

  const [activeTab, setActiveTab] = useState<FocusTab>('timer');
  const [store, setStore] = useState<FocusStoreState>(() => loadFocusState(userId));
  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [pomoPreset, setPomoPreset] = useState(POMODORO_PRESETS[0]);
  const [countdownMin, setCountdownMin] = useState(45);
  const [subject, setSubject] = useState<string>(FOCUS_SUBJECTS[0]);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [running, setRunning] = useState(false);
  const [strictActive, setStrictActive] = useState(false);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [sound, setSound] = useState<AmbientSoundId>('off');
  const [volume, setVolume] = useState(0.5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distractions, setDistractions] = useState(0);
  const [guardMsg, setGuardMsg] = useState<string | null>(null);
  const [newChannel, setNewChannel] = useState('');
  const [customRoomCode, setCustomRoomCode] = useState('');
  const [shieldActive, setShieldActive] = useState(false);
  const [lastBlocked, setLastBlocked] = useState<{ label: string; at: string } | null>(null);
  const [roomCounts, setRoomCounts] = useState<Record<string, number>>({});
  const [syncStatus, setSyncStatus] = useState<'local' | 'synced' | 'syncing'>('local');
  const intervalRef = useRef<number | null>(null);
  const backendSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    setStore(loadFocusState(userId));
  }, [userId]);

  const updateStore = (updater: (prev: FocusStoreState) => FocusStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      saveFocusState(next, userId);
      return next;
    });
  };

  // Sync Electron Strict Mode
  useEffect(() => {
    if (!isDesktop) return;
    void window.sharpMindDesktop?.focus?.setStrictMode(strictActive);
    return () => {
      void window.sharpMindDesktop?.focus?.setStrictMode(false);
    };
  }, [strictActive, isDesktop]);

  // Real Windows Focus Shield (foreground window monitor for Instagram/Shorts/Reddit/Steam/YouTube Study Mode)
  useEffect(() => {
    const startShield = isDesktop ? window.sharpMindDesktop?.focus?.startShield : undefined;
    const stopShield = isDesktop ? window.sharpMindDesktop?.focus?.stopShield : undefined;
    if (!startShield) return;
    const payload = {
      rules: store.rules.map((r) => ({ id: r.id, label: r.label, enabled: r.enabled })),
      youtubeStudyMode: store.youtubeStudyMode,
      allowedYtChannels: store.allowedYtChannels,
      strictMode: strictActive,
    };
    if (running && phase === 'focus') {
      void startShield(payload).then((s) => setShieldActive(Boolean(s?.active)));
    } else if (stopShield) {
      void stopShield().then(() => setShieldActive(false));
    }
  }, [isDesktop, running, phase]);

  useEffect(() => {
    if (!isDesktop || !shieldActive) return;
    void window.sharpMindDesktop?.focus?.updateShield?.({
      rules: store.rules.map((r) => ({ id: r.id, label: r.label, enabled: r.enabled })),
      youtubeStudyMode: store.youtubeStudyMode,
      allowedYtChannels: store.allowedYtChannels,
      strictMode: strictActive,
    });
  }, [isDesktop, shieldActive, store.rules, store.youtubeStudyMode, store.allowedYtChannels, strictActive]);

  useEffect(() => {
    if (!isDesktop || !window.sharpMindDesktop?.focus?.onDistraction) return;
    return window.sharpMindDesktop.focus.onDistraction((ev) => {
      setDistractions((d) => d + 1);
      setLastBlocked({ label: ev.label, at: ev.at });
      setGuardMsg(`Focus Shield blocked ${ev.label}${ev.windowTitle ? ` (${ev.windowTitle.slice(0, 60)})` : ''}.`);
      if (backendSessionIdRef.current) {
        void apiClient.focus.logInterruption(backendSessionIdRef.current, { reason: ev.label, durationSeconds: 10 }).catch(() => {});
      }
    });
  }, [isDesktop]);

  useEffect(() => () => {
    if (isDesktop) void window.sharpMindDesktop?.focus?.stopShield?.();
  }, [isDesktop]);

  // Real Supabase Realtime Presence for live Focus Rooms across Desktop & Android
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const roomId = store.joinedRoomId || 'lobby';
    const key = userId || `guest-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase.channel('sharpmind:focus-rooms:presence', {
      config: { presence: { key } },
    });
    const refreshCounts = () => {
      const state = channel.presenceState<{ room?: string; name?: string; studying?: boolean }>();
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
      .on('presence', { event: 'sync' }, refreshCounts)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            room: roomId,
            name: user?.fullName || 'Student',
            studying: running && phase === 'focus',
            subject,
          });
        }
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [store.joinedRoomId, userId, user?.fullName, running, phase, subject]);

  // Hydrate completed sessions from backend API when signed in
  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    apiClient.focus
      .listSessions({ status: 'completed', limit: 50 })
      .then((res) => {
        if (!mounted) return;
        setSyncStatus('synced');
        if (!res.sessions.length) return;
        const remote = res.sessions.map((s) => {
          const dt = new Date(s.endedAt || s.startedAt || Date.now());
          const dateKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
          return {
            id: s.id,
            subject: s.subjectId
              ? s.subjectId.charAt(0).toUpperCase() + s.subjectId.slice(1)
              : 'Focus',
            mode: 'pomodoro' as const,
            durationMinutes: Math.max(1, Math.round((s.actualDurationSeconds || 0) / 60)),
            strict: false,
            distractionsBlocked: s.interruptions || 0,
            completedAt: dt.toISOString(),
            dateKey,
          };
        });
        setStore((prev) => {
          const seen = new Set(prev.sessions.map((x) => x.id));
          const merged = [...prev.sessions];
          for (const r of remote) {
            if (!seen.has(r.id)) merged.push(r);
          }
          merged.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
          const next = { ...prev, sessions: merged.slice(0, 200) };
          saveFocusState(next, userId);
          return next;
        });
      })
      .catch(() => {
        if (mounted) setSyncStatus('local');
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  // Ambient audio lifecycle
  useEffect(() => {
    if (running && phase === 'focus' && sound !== 'off') {
      focusAudio.play(sound, volume);
    } else if (!running || sound === 'off') {
      focusAudio.stop();
    }
  }, [running, phase, sound, volume]);

  useEffect(() => () => focusAudio.stop(), []);

  // Reset clock when mode/preset changes while stopped
  useEffect(() => {
    if (running) return;
    setPhase('focus');
    setElapsedSec(0);
    setDistractions(0);
    setGuardMsg(null);
    if (mode === 'pomodoro') setSecondsLeft(pomoPreset.focus * 60);
    else if (mode === 'countdown') setSecondsLeft(countdownMin * 60);
    else setSecondsLeft(0);
  }, [mode, pomoPreset, countdownMin, running]);

  // Focus Guard: warn on window blur while in focus session
  useEffect(() => {
    if (!running || phase !== 'focus' || !store.focusGuardEnabled) return;
    const onBlur = () => {
      setDistractions((d) => d + 1);
      setGuardMsg('Focus Guard: You left SharpMind during a focus block — come right back!');
      void window.sharpMindDesktop?.focus?.notify(
        'Focus Guard',
        `Stay locked in on ${subject}! Return to SharpMind.`
      );
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [running, phase, store.focusGuardEnabled, subject]);

  const finishFocusSession = (minutesCompleted: number) => {
    const mins = Math.max(1, Math.round(minutesCompleted));
    updateStore((prev) => ({
      ...prev,
      sessions: [
        {
          id: `fs-${Date.now()}`,
          subject,
          mode,
          durationMinutes: mins,
          strict: strictActive,
          distractionsBlocked: distractions,
          completedAt: new Date().toISOString(),
          dateKey: todayDateKey(),
        },
        ...prev.sessions.slice(0, 199),
      ],
    }));
    setStrictActive(false);
    const activeBackendId = backendSessionIdRef.current;
    backendSessionIdRef.current = null;
    if (activeBackendId) {
      setSyncStatus('syncing');
      void apiClient.focus
        .completeSession(activeBackendId, {
          actualDurationSeconds: mins * 60,
          reflection: { productivityScore: strictActive ? 5 : 4, completedObjective: true },
        })
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('local'));
    }
    void window.sharpMindDesktop?.focus?.notify(
      'Focus Session Complete!',
      `Great work — ${mins} min of ${subject} logged to your streak.`
    );
  };

  // Main Timer Loop
  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setElapsedSec((e) => e + 1);
        return;
      }
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        return 0;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, mode]);

  // Trigger session/break completion cleanly outside React state updater
  useEffect(() => {
    if (!running || mode === 'stopwatch' || secondsLeft > 0) return;
    if (phase === 'focus') {
      const mins = mode === 'pomodoro' ? pomoPreset.focus : countdownMin;
      finishFocusSession(mins);
      if (mode === 'pomodoro') {
        setPhase('break');
        setSecondsLeft(pomoPreset.brk * 60);
      } else {
        setRunning(false);
      }
    } else {
      setPhase('focus');
      setRunning(false);
      setSecondsLeft(pomoPreset.focus * 60);
      void window.sharpMindDesktop?.focus?.notify('Break Complete', 'Ready for your next focus sprint?');
    }
  }, [running, mode, secondsLeft, phase, pomoPreset, countdownMin]);

  const handleToggleFullscreen = async () => {
    if (!isDesktop) return;
    const next = !fullscreenActive;
    const res = await window.sharpMindDesktop?.focus?.setFullscreenFocus(next);
    setFullscreenActive(Boolean(res?.fullscreen));
  };

  const handleStopAndSave = () => {
    if (mode === 'stopwatch' && elapsedSec >= 60) {
      finishFocusSession(elapsedSec / 60);
    }
    setRunning(false);
    setStrictActive(false);
    setElapsedSec(0);
    setGuardMsg(null);
    setSecondsLeft(mode === 'pomodoro' ? pomoPreset.focus * 60 : mode === 'countdown' ? countdownMin * 60 : 0);
  };

  const totalCycleSeconds =
    mode === 'pomodoro'
      ? (phase === 'focus' ? pomoPreset.focus : pomoPreset.brk) * 60
      : mode === 'countdown'
      ? countdownMin * 60
      : 60;
  const pct =
    mode === 'stopwatch'
      ? ((elapsedSec % 60) / 60) * 100
      : Math.max(0, Math.min(100, ((totalCycleSeconds - secondsLeft) / Math.max(1, totalCycleSeconds)) * 100));
  const r = 104;
  const c = 2 * Math.PI * r;
  const dashOffset = c * (1 - pct / 100);

  // Insights aggregation
  const insights = useMemo(() => {
    const todayKey = todayDateKey();
    const totalMin = store.sessions.reduce((s, x) => s + x.durationMinutes, 0);
    const todayMin = store.sessions
      .filter((x) => x.dateKey === todayKey)
      .reduce((s, x) => s + x.durationMinutes, 0);
    const strictCount = store.sessions.filter((x) => x.strict).length;
    const strictPct = store.sessions.length ? Math.round((strictCount / store.sessions.length) * 100) : 0;
    const totalDistractions = store.sessions.reduce((s, x) => s + x.distractionsBlocked, 0);
    const streak = computeFocusStreak(store.sessions);

    const bySubject: Record<string, number> = {};
    for (const s of store.sessions) {
      bySubject[s.subject] = (bySubject[s.subject] || 0) + s.durationMinutes;
    }

    const weekLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const week = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - i));
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const mins = store.sessions
        .filter((s) => s.dateKey === key)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      return { key, label: weekLabels[dt.getDay()], mins };
    });
    const maxWeek = Math.max(60, ...week.map((w) => w.mins));

    return { totalMin, todayMin, strictPct, totalDistractions, streak, bySubject, week, maxWeek };
  }, [store.sessions]);

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h1>Focus</h1>
          <p>Regain-style deep work timer, real OS distraction shield, live study rooms &amp; focus insights.</p>
        </div>
        <span className={styles.desktopBadge}>
          ● {isDesktop ? (shieldActive ? 'Windows Shield Active' : 'Desktop Native Shield Ready') : 'Focus Preview'} · {syncStatus === 'synced' ? 'Cloud Synced' : syncStatus === 'syncing' ? 'Syncing…' : 'Local Ready'}
        </span>
      </div>

      <GlideTabs<FocusTab>
        ariaLabel="Focus workspace sections"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { id: 'timer', label: 'Timer' },
          { id: 'blocker', label: 'Block & Limits' },
          { id: 'rooms', label: 'Focus Rooms' },
          { id: 'insights', label: 'Insights' },
        ]}
      />

      {/* ================= 1. TIMER ================= */}
      {activeTab === 'timer' && (
        <div className={styles.timerGrid}>
          <div className={`${styles.card} ${styles.timerCard}`}>
            <GlideTabs<TimerMode>
              ariaLabel="Timer mode"
              compact
              value={mode}
              onChange={(m) => {
                if (!running) setMode(m);
              }}
              options={[
                { id: 'pomodoro', label: 'Pomodoro' },
                { id: 'countdown', label: 'Countdown' },
                { id: 'stopwatch', label: 'Stopwatch' },
              ]}
            />

            <span className={styles.statusPill} data-phase={running ? phase : 'idle'}>
              {running ? (phase === 'focus' ? `Deep Focus · ${subject}` : 'Break Time') : 'Ready'}
            </span>

            <div className={styles.ringWrap}>
              <svg viewBox="0 0 240 240" className={styles.ringSvg} aria-hidden="true">
                <circle cx="120" cy="120" r={r} className={styles.ringTrack} />
                <circle
                  cx="120"
                  cy="120"
                  r={r}
                  className={`${styles.ringFill} ${phase === 'break' ? styles.ringFillBreak : ''}`}
                  strokeDasharray={c}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className={styles.ringCenter}>
                <span className={styles.timeDisplay}>
                  {mode === 'stopwatch' ? formatClock(elapsedSec) : formatClock(secondsLeft)}
                </span>
                <span className={styles.timeSub}>
                  {strictActive ? 'Strict Lock ON' : `${insights.streak}d focus streak`}
                </span>
              </div>
            </div>

            {!running && mode === 'pomodoro' && (
              <div className={styles.presetRow}>
                {POMODORO_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`${styles.presetChip} ${pomoPreset.id === p.id ? styles.presetActive : ''}`}
                    onClick={() => setPomoPreset(p)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {!running && mode === 'countdown' && (
              <div className={styles.presetRow}>
                {COUNTDOWN_PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`${styles.presetChip} ${countdownMin === m ? styles.presetActive : ''}`}
                    onClick={() => setCountdownMin(m)}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            )}

            {guardMsg && <div className={styles.guardBanner} role="alert">{guardMsg}</div>}

            <div className={styles.controlRow}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => {
                  const next = !running;
                  setGuardMsg(null);
                  setRunning(next);
                  if (next && userId && !backendSessionIdRef.current) {
                    const targetMin = mode === 'pomodoro' ? pomoPreset.focus : mode === 'countdown' ? countdownMin : 45;
                    void apiClient.focus
                      .startSession({
                        objective: `${subject} ${mode} focus session`,
                        targetDurationMinutes: Math.max(5, Math.min(180, targetMin)),
                        subjectId: subject.toLowerCase(),
                      })
                      .then((s) => {
                        backendSessionIdRef.current = s.id;
                        setSyncStatus('synced');
                      })
                      .catch(() => setSyncStatus('local'));
                  } else if (next && backendSessionIdRef.current) {
                    void apiClient.focus.resumeSession(backendSessionIdRef.current).catch(() => {});
                  } else if (!next && backendSessionIdRef.current) {
                    void apiClient.focus.pauseSession(backendSessionIdRef.current).catch(() => {});
                  }
                }}
              >
                {running ? 'Pause' : mode === 'stopwatch' && elapsedSec > 0 ? 'Resume' : 'Start Focus'}
              </button>

              {running && strictActive ? (
                <HoldToConfirmButton
                  className={styles.secondaryBtn}
                  durationMs={1500}
                  hint="Hold 1.5s"
                  onConfirm={handleStopAndSave}
                >
                  End Strict Session
                </HoldToConfirmButton>
              ) : (
                <button type="button" className={styles.secondaryBtn} onClick={handleStopAndSave}>
                  {mode === 'stopwatch' && elapsedSec >= 60 ? 'Stop & Save' : 'Reset'}
                </button>
              )}

              {isDesktop && (
                <button type="button" className={styles.secondaryBtn} onClick={handleToggleFullscreen}>
                  {fullscreenActive ? 'Exit Fullscreen' : 'Fullscreen'}
                </button>
              )}
            </div>
          </div>

          <div className={styles.sideStack}>
            {/* Subject Tagging */}
            <div className={styles.card}>
              <h3 className={styles.sectionHeading}>Subject Tag</h3>
              <div className={styles.subjectGrid}>
                {FOCUS_SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`${styles.subjectBtn} ${subject === s ? styles.subjectBtnActive : ''}`}
                    onClick={() => setSubject(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Accountability Controls */}
            <div className={styles.card}>
              <h3 className={styles.sectionHeading}>Strict Accountability</h3>
              <div className={styles.toggleRow}>
                <div className={styles.toggleMeta}>
                  <strong>Strict Mode</strong>
                  <span>{isDesktop ? 'Pins window on top & blocks accidental close' : 'Requires hold-to-exit during sessions'}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={strictActive}
                  className={styles.switchBtn}
                  onClick={() => setStrictActive((v) => !v)}
                >
                  <span className={styles.switchThumb} />
                </button>
              </div>
              <div className={styles.toggleRow}>
                <div className={styles.toggleMeta}>
                  <strong>Focus Guard</strong>
                  <span>Nudges &amp; counts exits when window loses focus</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={store.focusGuardEnabled}
                  className={styles.switchBtn}
                  onClick={() => updateStore((prev) => ({ ...prev, focusGuardEnabled: !prev.focusGuardEnabled }))}
                >
                  <span className={styles.switchThumb} />
                </button>
              </div>
            </div>

            {/* Ambient Focus Audio */}
            <div className={styles.card}>
              <h3 className={styles.sectionHeading}>Focus Soundscapes</h3>
              <div className={styles.soundGrid}>
                {AMBIENT_SOUNDS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`${styles.soundBtn} ${sound === item.id ? styles.soundActive : ''}`}
                    onClick={() => setSound(item.id)}
                  >
                    <strong>{item.label}</strong>
                    <span>{item.desc}</span>
                  </button>
                ))}
              </div>
              <div className={styles.volumeRow}>
                <span>Volume</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    focusAudio.setVolume(v);
                  }}
                />
                <span>{Math.round(volume * 100)}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. BLOCK & LIMITS ================= */}
      {activeTab === 'blocker' && (
        <div className={styles.sideStack}>
          <div className={styles.platformNote}>
            <strong>Windows Focus Shield:</strong> {isDesktop ? (shieldActive ? 'Actively monitoring foreground windows every 2 seconds.' : 'Starts automatically whenever you begin a Focus session.') : 'Active inside the SharpMind Windows Desktop app.'} Detects Instagram Reels, YouTube Shorts, Reddit, X, Discord, Steam/games, and non-study YouTube titles in Study Mode — triggers native notifications and snaps SharpMind back to front when Strict Mode is ON.{lastBlocked ? ` Last blocked: ${lastBlocked.label}.` : ''} For Android system-wide Reels/Shorts blocking, install the native SharpMind Android app (AccessibilityService + UsageStats).
          </div>

          <div className={styles.card}>
            <div className={styles.toggleRow}>
              <div className={styles.toggleMeta}>
                <strong>YouTube Study Mode Allowlist</strong>
                <span>Permit only educational channels while blocking Shorts &amp; entertainment feeds.</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={store.youtubeStudyMode}
                className={styles.switchBtn}
                onClick={() => updateStore((p) => ({ ...p, youtubeStudyMode: !p.youtubeStudyMode }))}
              >
                <span className={styles.switchThumb} />
              </button>
            </div>
            <div className={styles.chipList} style={{ marginTop: '10px' }}>
              {store.allowedYtChannels.map((ch) => (
                <span key={ch} className={styles.channelChip}>
                  <span>{ch}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${ch}`}
                    onClick={() =>
                      updateStore((p) => ({
                        ...p,
                        allowedYtChannels: p.allowedYtChannels.filter((x) => x !== ch),
                      }))
                    }
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <form
              className={styles.addRow}
              onSubmit={(e) => {
                e.preventDefault();
                const name = newChannel.trim();
                if (!name) return;
                updateStore((p) => ({
                  ...p,
                  allowedYtChannels: p.allowedYtChannels.includes(name)
                    ? p.allowedYtChannels
                    : [...p.allowedYtChannels, name],
                }));
                setNewChannel('');
              }}
            >
              <input
                type="text"
                className={styles.addInput}
                placeholder="Add educational channel (e.g. Khan Academy)"
                value={newChannel}
                onChange={(e) => setNewChannel(e.target.value)}
              />
              <button type="submit" className={styles.secondaryBtn}>Add</button>
            </form>
          </div>

          <div className={styles.rulesGrid}>
            {store.rules.map((rule) => (
              <div key={rule.id} className={styles.ruleCard}>
                <div className={styles.ruleTop}>
                  <div>
                    <span className={styles.ruleCat}>
                      {rule.category === 'reels' ? 'Short-Form Block' : rule.category === 'web' ? 'Web Block' : 'App Limit'}
                    </span>
                    <strong style={{ display: 'block', marginTop: '2px' }}>{rule.label}</strong>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    className={styles.switchBtn}
                    onClick={() =>
                      updateStore((p) => ({
                        ...p,
                        rules: p.rules.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)),
                      }))
                    }
                  >
                    <span className={styles.switchThumb} />
                  </button>
                </div>
                <div className={styles.volumeRow}>
                  <span>Daily cap: <strong>{rule.dailyLimitMin}m</strong></span>
                  <input
                    type="range"
                    min="0"
                    max="120"
                    step="5"
                    value={rule.dailyLimitMin}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateStore((p) => ({
                        ...p,
                        rules: p.rules.map((r) => (r.id === rule.id ? { ...r, dailyLimitMin: val } : r)),
                      }));
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeading}>Smart Focus Schedules</h3>
            {store.schedules.map((sch) => (
              <div key={sch.id} className={styles.toggleRow}>
                <div className={styles.toggleMeta}>
                  <strong>{sch.title}</strong>
                  <span>{sch.windowLabel} · {sch.daysLabel}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sch.enabled}
                  className={styles.switchBtn}
                  onClick={() =>
                    updateStore((p) => ({
                      ...p,
                      schedules: p.schedules.map((s) => (s.id === sch.id ? { ...s, enabled: !s.enabled } : s)),
                    }))
                  }
                >
                  <span className={styles.switchThumb} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 3. MULTIPLAYER FOCUS ROOMS ================= */}
      {activeTab === 'rooms' && (
        <div className={styles.sideStack}>
          <div className={styles.platformNote}>
            <strong>Live Multiplayer Study Rooms:</strong> Connected to Supabase Realtime Presence. Counts below reflect real students currently inside each room across SharpMind Desktop and Android (zero simulated numbers).
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeading}>Join Private Room Code</h3>
            <form
              className={styles.addRow}
              onSubmit={(e) => {
                e.preventDefault();
                if (!customRoomCode.trim()) return;
                updateStore((p) => ({ ...p, joinedRoomId: `custom:${customRoomCode.trim().toUpperCase()}` }));
                setCustomRoomCode('');
              }}
            >
              <input
                type="text"
                className={styles.addInput}
                placeholder="Enter invite code (e.g. JEE2026)"
                value={customRoomCode}
                onChange={(e) => setCustomRoomCode(e.target.value)}
              />
              <button type="submit" className={styles.secondaryBtn}>Join Room</button>
            </form>
            {store.joinedRoomId?.startsWith('custom:') && (
              <p style={{ margin: '10px 0 0', fontSize: '0.84rem', color: '#10b981', fontWeight: 700 }}>
                Joined private room: {store.joinedRoomId.slice(7)}
              </p>
            )}
          </div>

          <div className={styles.rulesGrid}>
            {STUDY_ROOMS.map((room) => {
              const joined = store.joinedRoomId === room.id;
              return (
                <div key={room.id} className={`${styles.roomCard} ${joined ? styles.roomJoined : ''}`}>
                  <div className={styles.ruleTop}>
                    <strong>{room.name}</strong>
                    <span className={styles.presetChip}>{room.tag}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                    {room.description}
                  </p>
                  <div className={styles.ruleTop}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                      {room.cycleLabel} · {roomCounts[room.id] || 0} live now
                    </span>
                    <button
                      type="button"
                      className={joined ? styles.secondaryBtn : styles.primaryBtn}
                      onClick={() => updateStore((p) => ({ ...p, joinedRoomId: joined ? null : room.id }))}
                    >
                      {joined ? 'Leave' : 'Join'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 4. INSIGHTS ================= */}
      {activeTab === 'insights' && (
        <div className={styles.sideStack}>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{insights.todayMin}m</div>
              <div className={styles.statLabel}>Focused today</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{(insights.totalMin / 60).toFixed(1)}h</div>
              <div className={styles.statLabel}>Total focus time</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{insights.streak}d</div>
              <div className={styles.statLabel}>Focus streak</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{insights.strictPct}%</div>
              <div className={styles.statLabel}>Strict sessions</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statValue}>{insights.totalDistractions}</div>
              <div className={styles.statLabel}>Guard nudges</div>
            </div>
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeading}>7-Day Focus Rhythm (minutes)</h3>
            <div className={styles.weekBars}>
              {insights.week.map((day) => (
                <div key={day.key} className={styles.weekCol}>
                  <span style={{ fontSize: '0.68rem', color: 'var(--color-text-secondary)' }}>
                    {day.mins > 0 ? day.mins : ''}
                  </span>
                  <div
                    className={styles.weekBar}
                    style={{ height: `${Math.max(4, Math.round((day.mins / insights.maxWeek) * 100))}%` }}
                  />
                  <span className={styles.weekLabel}>{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <h3 className={styles.sectionHeading}>Subject Breakdown</h3>
            {Object.keys(insights.bySubject).length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                Complete your first focus session in the Timer tab to see subject time analytics.
              </p>
            ) : (
              Object.entries(insights.bySubject)
                .sort((a, b) => b[1] - a[1])
                .map(([sub, mins]) => (
                  <div key={sub} className={styles.barRow}>
                    <div className={styles.barMeta}>
                      <span>{sub}</span>
                      <span>{mins} min</span>
                    </div>
                    <div className={styles.barTrack}>
                      <div
                        className={styles.barFill}
                        style={{ width: `${Math.round((mins / Math.max(1, insights.totalMin)) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
