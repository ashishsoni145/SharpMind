import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

interface LessonStep {
  id: string;
  title: string;
  concept: string;
  prompt: string;
  kind: 'mc' | 'numeric';
  choices?: string[];
  answerIndex?: number;
  numericAnswer?: number;
  tolerance?: number;
  unit?: string;
  hint: string;
  explanation: string;
}

interface Track {
  id: string;
  icon: string;
  title: string;
  accent: string;
  desc: string;
  lessons: LessonStep[];
}

const DAILY_XP_GOAL = 50;

const TRACKS: Track[] = [
  {
    id: 'calculus',
    icon: '∫',
    title: 'Calculus',
    accent: '#10b981',
    desc: 'Tangent slopes, power rule & definite integrals.',
    lessons: [
      {
        id: 'calc-1',
        title: 'Tangent Slope',
        concept: 'The derivative f′(x) measures instantaneous rate of change at a point.',
        prompt: 'On y = x², what is the tangent slope dy/dx at x = 2?',
        kind: 'mc',
        choices: ['2', '4', '8'],
        answerIndex: 1,
        hint: 'Use the power rule: d/dx(xⁿ) = n·xⁿ⁻¹.',
        explanation: 'd/dx(x²) = 2x. At x = 2, slope = 2(2) = 4.',
      },
      {
        id: 'calc-2',
        title: 'Area Under a Line',
        concept: 'The definite integral ∫₀⁴ 2x dx equals the area under y = 2x from 0 to 4.',
        prompt: 'Compute ∫₀⁴ 2x dx:',
        kind: 'numeric',
        numericAnswer: 16,
        tolerance: 0.1,
        hint: 'Antiderivative of 2x is x². Evaluate F(4) − F(0).',
        explanation: '[x²]₀⁴ = 4² − 0² = 16 (also a triangle of base 4 and height 8: ½×4×8 = 16).',
      },
    ],
  },
  {
    id: 'motion',
    icon: '↗',
    title: 'Motion & Kinematics',
    accent: '#38bdf8',
    desc: 'Projectiles, velocity & energy conservation.',
    lessons: [
      {
        id: 'mot-1',
        title: 'Maximum Range Angle',
        concept: 'Range R = (u² sin 2θ)/g depends on sin(2θ).',
        prompt: 'Which launch angle maximizes horizontal range (ignoring air drag)?',
        kind: 'mc',
        choices: ['30°', '45°', '60°'],
        answerIndex: 1,
        hint: 'sin(2θ) hits its maximum value of 1 when 2θ = 90°.',
        explanation: 'At θ = 45°, 2θ = 90° and sin(90°) = 1, giving maximum range u²/g.',
      },
      {
        id: 'mot-2',
        title: 'Kinetic Energy',
        concept: 'KE = ½mv² grows with the square of speed.',
        prompt: 'Find KE of a 2 kg ball moving at 5 m/s:',
        kind: 'numeric',
        numericAnswer: 25,
        tolerance: 0.1,
        unit: 'J',
        hint: 'Square the velocity first: 5² = 25.',
        explanation: 'KE = ½ × 2 × 5² = 1 × 25 = 25 J.',
      },
    ],
  },
  {
    id: 'reactions',
    icon: '⚗',
    title: 'Chemical Reactions',
    accent: '#f59e0b',
    desc: 'Conservation of atoms & stoichiometry.',
    lessons: [
      {
        id: 'rxn-1',
        title: 'Balancing Water',
        concept: 'Mass is conserved: every element has equal atoms on both sides.',
        prompt: 'How many H₂ molecules react with 1 O₂ to form 2 H₂O?',
        kind: 'mc',
        choices: ['1', '2', '3'],
        answerIndex: 1,
        hint: '2 H₂O contains 4 hydrogen atoms in total.',
        explanation: '2 H₂ + O₂ → 2 H₂O balances 4 H and 2 O atoms on both sides.',
      },
      {
        id: 'rxn-2',
        title: 'Molar Mass of CO₂',
        concept: 'Add atomic masses (C = 12 g/mol, O = 16 g/mol).',
        prompt: 'What is the molar mass of CO₂ (in g/mol)?',
        kind: 'numeric',
        numericAnswer: 44,
        tolerance: 0.1,
        unit: 'g/mol',
        hint: 'One carbon plus two oxygens: 12 + 2(16).',
        explanation: '12 + 16 + 16 = 44 g/mol.',
      },
    ],
  },
  {
    id: 'waves',
    icon: '∿',
    title: 'Waves & Trig',
    accent: '#fb7185',
    desc: 'Period, frequency & wave speed.',
    lessons: [
      {
        id: 'wav-1',
        title: 'Period from Frequency',
        concept: 'Period T is the reciprocal of frequency f: T = 1/f.',
        prompt: 'If f = 4 Hz, what is the period T?',
        kind: 'mc',
        choices: ['0.25 s', '2 s', '4 s'],
        answerIndex: 0,
        hint: 'Divide 1 by 4 cycles per second.',
        explanation: 'T = 1 / 4 = 0.25 s per complete cycle.',
      },
      {
        id: 'wav-2',
        title: 'Wave Speed',
        concept: 'v = f · λ links frequency and wavelength.',
        prompt: 'A wave has f = 5 Hz and λ = 6 m. Find its speed:',
        kind: 'numeric',
        numericAnswer: 30,
        tolerance: 0.1,
        unit: 'm/s',
        hint: 'Multiply frequency by wavelength.',
        explanation: 'v = 5 Hz × 6 m = 30 m/s.',
      },
    ],
  },
  {
    id: 'forces',
    icon: '→',
    title: 'Vectors & Forces',
    accent: '#a78bfa',
    desc: 'Resultants, Newton’s 2nd law & equilibrium.',
    lessons: [
      {
        id: 'frc-1',
        title: 'Orthogonal Forces',
        concept: 'Perpendicular forces combine via the Pythagorean theorem.',
        prompt: 'Net force of 3 N east and 4 N north:',
        kind: 'mc',
        choices: ['5 N', '7 N', '1 N'],
        answerIndex: 0,
        hint: 'Recognize the 3–4–5 right triangle.',
        explanation: 'F_net = √(3² + 4²) = √25 = 5 N.',
      },
      {
        id: 'frc-2',
        title: 'Newton’s Second Law',
        concept: 'F = m · a links net force, mass, and acceleration.',
        prompt: 'What force accelerates a 4 kg block at 3 m/s²?',
        kind: 'numeric',
        numericAnswer: 12,
        tolerance: 0.1,
        unit: 'N',
        hint: 'Multiply mass (4) by acceleration (3).',
        explanation: 'F = 4 kg × 3 m/s² = 12 N.',
      },
    ],
  },
];

function dateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function calcStreak(activeDates: string[]): number {
  const set = new Set(activeDates);
  if (set.size === 0) return 0;
  let offset = set.has(dateKey(0)) ? 0 : -1;
  let streak = 0;
  while (set.has(dateKey(offset))) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

interface HomeProgress {
  xp: number;
  dailyXp: Record<string, number>;
  completedIds: string[];
  activeDates: string[];
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const { user, profile } = useAuth();
  const router = useRouter();
  const storageKey = `sharpmind_mobile_home_v2_${user?.id || 'guest'}`;

  const [progress, setProgress] = useState<HomeProgress>({
    xp: 0,
    dailyXp: {},
    completedIds: [],
    activeDates: [],
  });
  const [activeLesson, setActiveLesson] = useState<{ track: Track; index: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [numericInput, setNumericInput] = useState('');
  const [checked, setChecked] = useState<'correct' | 'wrong' | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!raw) return;
        const p = JSON.parse(raw) as Partial<HomeProgress>;
        setProgress({
          xp: Number(p.xp || 0),
          dailyXp: p.dailyXp && typeof p.dailyXp === 'object' ? p.dailyXp : {},
          completedIds: Array.isArray(p.completedIds) ? p.completedIds : [],
          activeDates: Array.isArray(p.activeDates) ? p.activeDates : [],
        });
      })
      .catch(() => {});
  }, [storageKey]);

  const awardLesson = (lessonId: string) => {
    const today = dateKey(0);
    setProgress((prev) => {
      const alreadyDone = prev.completedIds.includes(lessonId);
      const gain = alreadyDone ? 5 : 25;
      const next: HomeProgress = {
        xp: prev.xp + gain,
        dailyXp: { ...prev.dailyXp, [today]: (prev.dailyXp[today] || 0) + gain },
        completedIds: alreadyDone ? prev.completedIds : [...prev.completedIds, lessonId],
        activeDates: prev.activeDates.includes(today) ? prev.activeDates : [...prev.activeDates, today],
      };
      AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const currentStep = activeLesson ? activeLesson.track.lessons[activeLesson.index] : null;
  const streak = useMemo(() => calcStreak(progress.activeDates), [progress.activeDates]);
  const todayXp = progress.dailyXp[dateKey(0)] || 0;
  const goalPct = Math.min(100, Math.round((todayXp / DAILY_XP_GOAL) * 100));

  const checkAnswer = () => {
    if (!currentStep) return;
    if (currentStep.kind === 'mc') {
      if (picked === null) return;
      const ok = picked === currentStep.answerIndex;
      setChecked(ok ? 'correct' : 'wrong');
      if (ok) awardLesson(currentStep.id);
    } else {
      const val = Number(numericInput.trim());
      if (!Number.isFinite(val)) return;
      const ok = Math.abs(val - (currentStep.numericAnswer || 0)) <= (currentStep.tolerance ?? 0.1);
      setChecked(ok ? 'correct' : 'wrong');
      if (ok) awardLesson(currentStep.id);
    }
  };

  const resetStepState = () => {
    setPicked(null);
    setNumericInput('');
    setChecked(null);
    setShowHint(false);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>SHARPMIND STUDY ECOSYSTEM</Text>
            <Text style={[styles.title, { color: colors.text }]}>
              Hi, {profile.fullName.split(' ')[0]}
            </Text>
          </View>
          {!user ? (
            <Pressable
              onPress={() => router.push('/login')}
              style={[styles.signInPill, { backgroundColor: colors.primaryBg }]}
            >
              <Text style={{ color: colors.primaryFg, fontWeight: '800', fontSize: 12 }}>Sign In</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statsRow}>
            <View>
              <Text style={[styles.statBig, { color: colors.warning }]}>▲ {streak}d</Text>
              <Text style={[styles.statSub, { color: colors.textMuted }]}>Daily streak</Text>
            </View>
            <View>
              <Text style={[styles.statBig, { color: colors.accent }]}>{todayXp}/{DAILY_XP_GOAL}</Text>
              <Text style={[styles.statSub, { color: colors.textMuted }]}>Today’s XP goal</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/focus')}
              style={[styles.focusCta, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}
            >
              <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 12 }}>Start Focus →</Text>
            </Pressable>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}>
            <View style={[styles.progressFill, { width: `${goalPct}%`, backgroundColor: colors.accent }]} />
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            {progress.completedIds.length}/10 lessons mastered · {progress.xp} total XP
          </Text>
        </View>

        {activeLesson && currentStep ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: activeLesson.track.accent }]}>
            <View style={styles.topRow}>
              <Text style={{ color: activeLesson.track.accent, fontWeight: '800', fontSize: 13 }}>
                {activeLesson.track.icon} {activeLesson.track.title} · Step {activeLesson.index + 1}/{activeLesson.track.lessons.length}
              </Text>
              <Pressable onPress={() => { setActiveLesson(null); resetStepState(); }}>
                <Text style={{ color: colors.textMuted, fontWeight: '700' }}>Close</Text>
              </Pressable>
            </View>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 17 }}>{currentStep.title}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}>{currentStep.concept}</Text>
            <Text style={[styles.question, { color: colors.text }]}>{currentStep.prompt}</Text>

            {currentStep.kind === 'mc' && currentStep.choices ? (
              <View style={{ gap: 8 }}>
                {currentStep.choices.map((ch, idx) => {
                  const isSelected = picked === idx;
                  const isRight = checked !== null && idx === currentStep.answerIndex;
                  const isWrong = checked === 'wrong' && isSelected;
                  return (
                    <Pressable
                      key={ch}
                      onPress={() => { setPicked(idx); setChecked(null); }}
                      style={[
                        styles.choice,
                        {
                          backgroundColor: isRight ? 'rgba(16,185,129,0.18)' : isWrong ? 'rgba(244,63,94,0.18)' : colors.surfaceAlt,
                          borderColor: isRight ? '#10b981' : isWrong ? '#f43f5e' : isSelected ? activeLesson.track.accent : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: colors.text, fontWeight: '700' }}>{ch}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <TextInput
                  placeholder="Enter numeric answer"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={numericInput}
                  onChangeText={(t) => { setNumericInput(t); setChecked(null); }}
                  style={[styles.numInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
                />
                {currentStep.unit ? (
                  <Text style={{ color: colors.textMuted, fontWeight: '700' }}>{currentStep.unit}</Text>
                ) : null}
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Pressable
                onPress={checkAnswer}
                style={[styles.checkBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={{ color: '#090909', fontWeight: '800' }}>Check Answer</Text>
              </Pressable>
              <Pressable onPress={() => setShowHint((h) => !h)}>
                <Text style={{ color: colors.sky, fontWeight: '700', fontSize: 12 }}>
                  {showHint ? 'Hide Hint' : 'Show Hint'}
                </Text>
              </Pressable>
            </View>

            {showHint ? (
              <Text style={{ color: colors.sky, fontSize: 12, lineHeight: 18 }}>Hint: {currentStep.hint}</Text>
            ) : null}

            {checked ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: checked === 'correct' ? colors.accent : colors.warning, fontSize: 13, lineHeight: 19 }}>
                  {checked === 'correct'
                    ? progress.completedIds.includes(currentStep.id)
                      ? 'Correct! — '
                      : 'Spot on! +25 XP — '
                    : 'Not quite — '}
                  {currentStep.explanation}
                </Text>
                {checked === 'correct' && activeLesson.index < activeLesson.track.lessons.length - 1 ? (
                  <Pressable
                    onPress={() => {
                      setActiveLesson({ track: activeLesson.track, index: activeLesson.index + 1 });
                      resetStepState();
                    }}
                    style={[styles.checkBtn, { backgroundColor: colors.primaryBg, alignSelf: 'flex-start' }]}
                  >
                    <Text style={{ color: colors.primaryFg, fontWeight: '800' }}>Next Lesson →</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Interactive Tracks</Text>
        <View style={{ gap: 12 }}>
          {TRACKS.map((t) => {
            const doneCount = t.lessons.filter((l) => progress.completedIds.includes(l.id)).length;
            return (
              <Pressable
                key={t.id}
                onPress={() => { setActiveLesson({ track: t, index: 0 }); resetStepState(); }}
                style={[styles.trackCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={[styles.trackIcon, { backgroundColor: `${t.accent}22`, borderColor: `${t.accent}55` }]}>
                  <Text style={{ color: t.accent, fontSize: 20, fontWeight: '800' }}>{t.icon}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.trackTitle, { color: colors.text }]}>{t.title}</Text>
                  <Text style={[styles.trackDesc, { color: colors.textMuted }]}>{t.desc}</Text>
                  <Text style={{ color: t.accent, fontSize: 11, fontWeight: '700', marginTop: 3 }}>
                    {doneCount}/{t.lessons.length} mastered
                  </Text>
                </View>
                <Text style={{ color: t.accent, fontWeight: '800' }}>→</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 14, paddingBottom: 36 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, fontWeight: '800', marginTop: 2 },
  signInPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statBig: { fontSize: 20, fontWeight: '800' },
  statSub: { fontSize: 11 },
  focusCta: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  progressTrack: { height: 7, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginTop: 4 },
  trackCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  trackIcon: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  trackTitle: { fontSize: 16, fontWeight: '800' },
  trackDesc: { fontSize: 12, marginTop: 2 },
  question: { fontSize: 15, fontWeight: '700', lineHeight: 22 },
  choice: { borderWidth: 1.5, borderRadius: 12, padding: 12 },
  numInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  checkBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12 },
});
