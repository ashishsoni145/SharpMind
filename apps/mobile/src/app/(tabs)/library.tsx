import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

interface MaterialRow {
  id: string;
  title: string;
  source_type: string;
  subject_id?: string | null;
  file_url?: string | null;
  processing_status?: string | null;
  summary?: { overview?: string } | null;
  isOfficialLink?: boolean;
}

const OFFICIAL_NCERT_RESOURCES: MaterialRow[] = [
  {
    id: 'ncert-portal',
    title: 'NCERT Official Textbooks Portal (Class 11 & 12)',
    source_type: 'ncert_official',
    subject_id: 'all',
    file_url: 'https://ncert.nic.in/textbook.php',
    summary: { overview: 'Free official PDF downloads for Physics, Chemistry, Mathematics & Biology.' },
    isOfficialLink: true,
  },
  {
    id: 'cbse-pyq',
    title: 'CBSE Official Sample Papers & Marking Schemes',
    source_type: 'cbse_official',
    subject_id: 'all',
    file_url: 'https://cbseacademic.nic.in/SQP_CLASSXII_2024-25.html',
    summary: { overview: 'Official board sample papers and step-by-step marking schemes.' },
    isOfficialLink: true,
  },
  {
    id: 'jee-main',
    title: 'NTA JEE Main Official Syllabus & Mock Portal',
    source_type: 'nta_official',
    subject_id: 'all',
    file_url: 'https://jeemain.nta.nic.in/',
    summary: { overview: 'Latest NTA official notices, syllabus PDFs & exam updates.' },
    isOfficialLink: true,
  },
];

export default function LibraryScreen() {
  const { colors } = useTheme();
  const [items, setItems] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    if (!supabase) {
      setItems([]);
      setError('Supabase is not configured. Showing verified official portals.');
      setLoading(false);
      return;
    }
    try {
      // Fixed: real Supabase table is `public.materials` (not `study_materials`)
      const { data, error: dbErr } = await supabase
        .from('materials')
        .select('id, title, source_type, subject_id, file_url, processing_status, summary')
        .order('created_at', { ascending: false })
        .limit(40);
      if (dbErr) {
        setError(`Could not load synced uploads: ${dbErr.message}`);
        setItems([]);
      } else {
        setItems((data as MaterialRow[]) || []);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to fetch library materials');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(() => {
    const merged = [...items, ...OFFICIAL_NCERT_RESOURCES];
    const q = search.trim().toLowerCase();
    if (!q) return merged;
    return merged.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.summary?.overview || '').toLowerCase().includes(q) ||
        (m.subject_id || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: '#a78bfa' }]}>CURRICULUM LIBRARY</Text>
        <Text style={[styles.title, { color: colors.text }]}>Study Materials</Text>

        <TextInput
          placeholder="Search NCERT, CBSE papers, uploads..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          style={[styles.search, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
        />

        {error ? (
          <View style={[styles.errBox, { borderColor: colors.warning, backgroundColor: `${colors.warning}16` }]}>
            <Text style={{ color: colors.warning, fontSize: 12, lineHeight: 18 }}>{error}</Text>
            <Pressable onPress={() => void load()}>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 12, marginTop: 4 }}>Retry Sync</Text>
            </Pressable>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
        ) : (
          <View style={{ gap: 10 }}>
            {items.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                No personal uploads yet in your account. Official NCERT, CBSE &amp; NTA references are ready below.
              </Text>
            ) : null}
            {visible.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  if (item.file_url) void Linking.openURL(item.file_url);
                }}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={{ color: item.isOfficialLink ? colors.sky : colors.accent, fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                    {item.source_type.replace(/_/g, ' ')}
                    {item.subject_id && item.subject_id !== 'all' ? ` · ${item.subject_id.toUpperCase()}` : ''}
                  </Text>
                  {item.file_url ? (
                    <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800' }}>Open ↗</Text>
                  ) : null}
                </View>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{item.title}</Text>
                {item.summary?.overview ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12, lineHeight: 18 }}>{item.summary.overview}</Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 12, paddingBottom: 36 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 2 },
  search: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  errBox: { borderWidth: 1, borderRadius: 12, padding: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 5 },
});
