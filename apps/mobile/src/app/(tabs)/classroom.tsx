import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

interface SubjectRow { id: string; name: string; code: string }
interface ChapterRow { id: string; code: string; title: string; description: string; grade_id: string }
interface ConceptRow { id: string; title: string; description?: string | null; key_formulas?: string[] | null }
interface QuestionRow {
  id: string;
  question_text: string;
  source_exam?: string | null;
  source_year?: number | null;
  is_pyq?: boolean;
  difficulty_level?: string | null;
  explanation?: string | null;
  hint?: string | null;
}

type ChapterTab = 'notes' | 'formulas' | 'questions';
type QuestionSubTab = 'pyq' | 'ncert' | 'practice';

const FLAGSHIP_PHY_12_CH1 = {
  formulas: [
    { label: 'Quantization of Charge', eq: 'q = ± n · e   (e = 1.6 × 10⁻¹⁹ C)' },
    { label: 'Coulomb’s Law', eq: 'F = (1 / 4πε₀) · (|q₁ q₂| / r²)' },
    { label: 'Electric Field (Point Charge)', eq: 'E = (1 / 4πε₀) · (q / r²)' },
    { label: 'Electric Dipole Moment', eq: 'p = q · 2a   (from −q to +q)' },
    { label: 'Gauss’s Law', eq: '∮ E · dA = q_enclosed / ε₀' },
    { label: 'Infinite Line Charge Field', eq: 'E = λ / (2πε₀r)' },
    { label: 'Infinite Plane Sheet Field', eq: 'E = σ / (2ε₀)' },
  ],
  questions: {
    pyq: [
      {
        id: 'cur-cbse-2024',
        q: '[CBSE 2024] Two identical conducting spheres carry charges +q and −3q separated by distance d. They are touched together and separated by d again. Find the new force.',
        solution: 'On contact, charge redistributes equally: q′ = (q − 3q)/2 = −q on each sphere. Magnitude of force F′ = k q² / d² = (1/3) F_initial (now repulsive).',
      },
      {
        id: 'cur-jee-2024',
        q: '[JEE Main 2024] If electric flux entering a closed surface is Φ₁ and leaving is Φ₂, what is the enclosed charge?',
        solution: 'Net outward flux Φ_net = Φ₂ − Φ₁. By Gauss’s law, q_enclosed = ε₀ (Φ₂ − Φ₁).',
      },
    ],
    ncert: [
      {
        id: 'cur-ncert-1',
        q: 'NCERT Ex 1.1: What is the force between two small charged spheres of 2×10⁻⁷ C and 3×10⁻⁷ C placed 30 cm apart in air?',
        solution: 'F = 9×10⁹ × (2×10⁻⁷ × 3×10⁻⁷) / (0.3)² = 6×10⁻³ N (repulsive).',
      },
    ],
    practice: [
      {
        id: 'cur-prac-1',
        q: '[Easy] A point charge of 2 μC is at the center of a cubic Gaussian surface of edge 9 cm. What is the net flux?',
        solution: 'Flux depends only on enclosed charge: Φ = q/ε₀ = (2×10⁻⁶) / (8.854×10⁻¹²) ≈ 2.26 × 10⁵ N·m²/C.',
      },
    ],
  },
};

export default function ClassroomScreen() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [chapters, setChapters] = useState<ChapterRow[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectRow | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterRow | null>(null);
  const [concepts, setConcepts] = useState<ConceptRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [chapterTab, setChapterTab] = useState<ChapterTab>('notes');
  const [qSubTab, setQSubTab] = useState<QuestionSubTab>('pyq');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [examTrack, setExamTrack] = useState<'boards' | 'jee'>('boards');

  useEffect(() => {
    if (!supabase) {
      setError('Supabase is not configured.');
      setLoading(false);
      return;
    }
    supabase
      .from('subjects')
      .select('id, name, code')
      .order('name')
      .then(({ data, error: dbErr }) => {
        if (dbErr) setError(dbErr.message);
        setSubjects((data as SubjectRow[]) || []);
        setLoading(false);
      });
  }, []);

  const openSubject = async (sub: SubjectRow) => {
    setSelectedSubject(sub);
    setSelectedChapter(null);
    setError('');
    if (!supabase) return;
    setLoading(true);
    let query = supabase
      .from('curriculum_nodes')
      .select('id, code, title, description, grade_id')
      .eq('subject_id', sub.id)
      .eq('node_type', 'chapter')
      .order('sequence_order');
    if (profile.grade !== 'dropper') {
      query = query.eq('grade_id', profile.grade);
    }
    const { data, error: dbErr } = await query;
    if (dbErr) setError(dbErr.message);
    setChapters((data as ChapterRow[]) || []);
    setLoading(false);
  };

  const openChapter = async (ch: ChapterRow) => {
    setSelectedChapter(ch);
    setChapterTab('notes');
    setQSubTab('pyq');
    setRevealedIds({});
    setError('');
    if (!supabase) return;
    setLoading(true);
    try {
      const [{ data: mappings }, { data: qData }] = await Promise.all([
        supabase
          .from('concept_curriculum_mappings')
          .select('concepts(id, title, description)')
          .eq('curriculum_node_id', ch.id),
        supabase
          .from('questions')
          .select('id, question_text, source_exam, source_year, is_pyq, difficulty_level, explanation, hint')
          .eq('curriculum_node_id', ch.id)
          .limit(30),
      ]);
      const mappedConcepts = (mappings || [])
        .map((m: any) => m.concepts)
        .filter(Boolean) as ConceptRow[];
      setConcepts(mappedConcepts);
      const cleanQs = ((qData as QuestionRow[]) || []).filter(
        (q) => !/^unique test pyq:/i.test(q.question_text || '')
      );
      setQuestions(cleanQs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load chapter details');
    } finally {
      setLoading(false);
    }
  };

  const isFlagshipCh1 = useMemo(
    () => Boolean(selectedChapter && /electric charges/i.test(selectedChapter.title)),
    [selectedChapter]
  );

  const gradeLabel =
    profile.grade === 'class_11'
      ? 'Class 11 Syllabus'
      : profile.grade === 'class_12'
      ? 'Class 12 Syllabus'
      : 'Dropper Full Syllabus';

  const visibleSubTabs: QuestionSubTab[] = examTrack === 'boards' ? ['pyq', 'ncert', 'practice'] : ['pyq', 'practice'];

  const toggleReveal = (id: string) => setRevealedIds((p) => ({ ...p, [id]: !p[id] }));

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.eyebrow, { color: colors.sky }]}>{gradeLabel.toUpperCase()}</Text>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {selectedChapter ? selectedChapter.title : selectedSubject ? selectedSubject.name : 'Classroom'}
            </Text>
          </View>
          {selectedChapter ? (
            <Pressable
              onPress={() => setSelectedChapter(null)}
              style={[styles.pill, { borderColor: colors.border, backgroundColor: colors.surface }]}
            >
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>← Chapters</Text>
            </Pressable>
          ) : selectedSubject ? (
            <Pressable
              onPress={() => { setSelectedSubject(null); setChapters([]); }}
              style={[styles.pill, { borderColor: colors.border, backgroundColor: colors.surface }]}
            >
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>← Subjects</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.trackSwitch, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {(['boards', 'jee'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => {
                setExamTrack(t);
                if (t === 'jee' && qSubTab === 'ncert') setQSubTab('pyq');
              }}
              style={[styles.trackOption, examTrack === t ? { backgroundColor: colors.primaryBg } : null]}
            >
              <Text style={{ color: examTrack === t ? colors.primaryFg : colors.textMuted, fontWeight: '800', fontSize: 12 }}>
                {t === 'boards' ? 'Boards (PYQ · NCERT · Practice)' : 'JEE (PYQ · Practice)'}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? (
          <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>
        ) : null}

        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
        ) : !selectedSubject ? (
          <View style={{ gap: 10 }}>
            {subjects.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => openSubject(s)}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View>
                  <Text style={[styles.code, { color: colors.accent }]}>{s.code}</Text>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{s.name}</Text>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 18 }}>→</Text>
              </Pressable>
            ))}
          </View>
        ) : !selectedChapter ? (
          <View style={{ gap: 10 }}>
            {chapters.length === 0 ? (
              <Text style={{ color: colors.textMuted }}>No chapters found for {gradeLabel}.</Text>
            ) : (
              chapters.map((ch, i) => (
                <Pressable
                  key={ch.id}
                  onPress={() => openChapter(ch)}
                  style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.code, { color: colors.accent }]}>
                      Ch {i + 1} · {ch.code}
                    </Text>
                    <Text style={{ color: colors.sky, fontSize: 11, fontWeight: '700' }}>Open Topics →</Text>
                  </View>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{ch.title}</Text>
                  {ch.description ? (
                    <Text style={[styles.desc, { color: colors.textMuted }]}>{ch.description}</Text>
                  ) : null}
                </Pressable>
              ))
            )}
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {/* Chapter detail tabs */}
            <View style={[styles.trackSwitch, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {([
                ['notes', 'Notes & Topics'],
                ['formulas', 'Formulas'],
                ['questions', 'Exam Qs'],
              ] as const).map(([id, label]) => (
                <Pressable
                  key={id}
                  onPress={() => setChapterTab(id)}
                  style={[styles.trackOption, chapterTab === id ? { backgroundColor: colors.accent } : null]}
                >
                  <Text style={{ color: chapterTab === id ? '#090909' : colors.textMuted, fontWeight: '800', fontSize: 12 }}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {chapterTab === 'notes' && (
              <View style={{ gap: 10 }}>
                <View style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.code, { color: colors.accent }]}>CHAPTER OVERVIEW</Text>
                  <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>
                    {selectedChapter.description || 'Official syllabus topics aligned with your enrolled class.'}
                  </Text>
                </View>
                {concepts.length > 0 ? (
                  concepts.map((c, idx) => (
                    <View key={c.id} style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.code, { color: colors.sky }]}>TOPIC {idx + 1}</Text>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>{c.title}</Text>
                      {c.description ? (
                        <Text style={[styles.desc, { color: colors.textMuted }]}>{c.description}</Text>
                      ) : null}
                    </View>
                  ))
                ) : (
                  <View style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}>
                      Detailed topic notes for this chapter are available in the Web/Desktop Classroom. Open sharp-mind web for interactive 3D simulations &amp; full formula sheets.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {chapterTab === 'formulas' && (
              <View style={{ gap: 10 }}>
                {isFlagshipCh1 ? (
                  FLAGSHIP_PHY_12_CH1.formulas.map((f) => (
                    <View key={f.label} style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.code, { color: colors.accent }]}>{f.label}</Text>
                      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800', letterSpacing: 0.2 }}>
                        {f.eq}
                      </Text>
                    </View>
                  ))
                ) : (
                  <View style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                      Verified formula sheets for all chapters are expanding chapter-by-chapter. Flagship Class 12 Physics Ch 1 (Electric Charges and Fields) is fully seeded here today.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {chapterTab === 'questions' && (
              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {visibleSubTabs.map((st) => (
                    <Pressable
                      key={st}
                      onPress={() => setQSubTab(st)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: qSubTab === st ? colors.primaryBg : colors.surface,
                          borderColor: qSubTab === st ? colors.primaryBg : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: qSubTab === st ? colors.primaryFg : colors.textMuted, fontWeight: '800', fontSize: 12, textTransform: 'uppercase' }}>
                        {st === 'pyq' ? (examTrack === 'boards' ? 'PYQ 2019–26' : 'JEE PYQ') : st}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {isFlagshipCh1 ? (
                  FLAGSHIP_PHY_12_CH1.questions[qSubTab].map((item) => (
                    <View key={item.id} style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{item.q}</Text>
                      <Pressable onPress={() => toggleReveal(item.id)}>
                        <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 12 }}>
                          {revealedIds[item.id] ? 'Hide step-by-step solution' : 'Show step-by-step solution'}
                        </Text>
                      </Pressable>
                      {revealedIds[item.id] ? (
                        <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}>
                          {item.solution}
                        </Text>
                      ) : null}
                    </View>
                  ))
                ) : questions.length > 0 ? (
                  questions
                    .filter((q) => (qSubTab === 'pyq' ? q.is_pyq : qSubTab === 'practice' ? !q.is_pyq : true))
                    .map((q) => (
                      <View key={q.id} style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                        <Text style={[styles.code, { color: colors.warning }]}>
                          {q.source_exam || 'Practice'} {q.source_year || ''} · {(q.difficulty_level || 'moderate').toUpperCase()}
                        </Text>
                        <Text style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>{q.question_text}</Text>
                        {q.explanation ? (
                          <>
                            <Pressable onPress={() => toggleReveal(q.id)}>
                              <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 12 }}>
                                {revealedIds[q.id] ? 'Hide step-by-step solution' : 'Show step-by-step solution'}
                              </Text>
                            </Pressable>
                            {revealedIds[q.id] ? (
                              <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 19 }}>{q.explanation}</Text>
                            ) : null}
                          </>
                        ) : null}
                      </View>
                    ))
                ) : (
                  <View style={[styles.chapterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                      No verified {qSubTab.toUpperCase()} questions indexed for this chapter yet (never fabricated).
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 14, paddingBottom: 36 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 26, fontWeight: '800', marginTop: 2 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  trackSwitch: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 4, gap: 4 },
  trackOption: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: 16, padding: 16 },
  chapterCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 6 },
  code: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  cardTitle: { fontSize: 16, fontWeight: '800', marginTop: 2 },
  desc: { fontSize: 13, lineHeight: 19 },
});
