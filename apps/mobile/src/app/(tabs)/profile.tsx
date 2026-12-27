import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

const GRADES = [
  { id: 'class_11' as const, label: 'Class 11' },
  { id: 'class_12' as const, label: 'Class 12' },
  { id: 'dropper' as const, label: 'Dropper' },
];

const BOARDS = [
  { id: 'cbse', label: 'CBSE' },
  { id: 'icse', label: 'ISC' },
  { id: 'state_board', label: 'State' },
  { id: 'ib', label: 'IB' },
];

export default function ProfileScreen() {
  const { colors, mode, toggleTheme } = useTheme();
  const { user, profile, updateProfile, updatePassword, signOut } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [grade, setGrade] = useState<'class_11' | 'class_12' | 'dropper'>(profile.grade);
  const [board, setBoard] = useState(profile.board);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveErr, setSaveErr] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    setFullName(profile.fullName);
    setUsername(profile.username);
    setGrade(profile.grade);
    setBoard(profile.board);
  }, [profile]);

  const handleSave = async () => {
    setSaveMsg('');
    setSaveErr('');
    if (!fullName.trim()) {
      setSaveErr('Full name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ fullName, username, grade, board });
      setSaveMsg('Profile saved & synced across Web, Desktop & Android.');
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async () => {
    setPwMsg('');
    setPwErr('');
    setPwBusy(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (e) {
      setPwErr(e instanceof Error ? e.message : 'Unable to update password');
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>STUDENT IDENTITY</Text>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>

        {user ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.textMuted }]}>FULL NAME</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>USERNAME</Text>
              <TextInput
                value={username}
                autoCapitalize="none"
                onChangeText={(t) => setUsername(t.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
                placeholder="your_username"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
              />

              <Text style={[styles.label, { color: colors.textMuted }]}>EMAIL (VERIFIED)</Text>
              <View style={[styles.input, { borderColor: colors.border, backgroundColor: colors.surfaceAlt, opacity: 0.7 }]}>
                <Text style={{ color: colors.text }}>{user.email}</Text>
              </View>

              <Text style={[styles.label, { color: colors.textMuted }]}>CURRENT CLASS</Text>
              <View style={styles.chipRow}>
                {GRADES.map((g) => (
                  <Pressable
                    key={g.id}
                    onPress={() => setGrade(g.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: grade === g.id ? colors.primaryBg : colors.surfaceAlt,
                        borderColor: grade === g.id ? colors.primaryBg : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: grade === g.id ? colors.primaryFg : colors.textMuted, fontWeight: '700', fontSize: 12 }}>
                      {g.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {grade !== 'dropper' ? (
                <>
                  <Text style={[styles.label, { color: colors.textMuted }]}>BOARD</Text>
                  <View style={styles.chipRow}>
                    {BOARDS.map((b) => (
                      <Pressable
                        key={b.id}
                        onPress={() => setBoard(b.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: board === b.id ? colors.accent : colors.surfaceAlt,
                            borderColor: board === b.id ? colors.accent : colors.border,
                          },
                        ]}
                      >
                        <Text style={{ color: board === b.id ? '#090909' : colors.textMuted, fontWeight: '700', fontSize: 12 }}>
                          {b.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}

              {saveErr ? <Text style={{ color: colors.danger, fontSize: 12 }}>{saveErr}</Text> : null}
              {saveMsg ? <Text style={{ color: colors.accent, fontSize: 12 }}>{saveMsg}</Text> : null}

              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={[styles.primaryBtn, { backgroundColor: colors.primaryBg, opacity: saving ? 0.6 : 1 }]}
              >
                {saving ? (
                  <ActivityIndicator color={colors.primaryFg} />
                ) : (
                  <Text style={{ color: colors.primaryFg, fontWeight: '800', fontSize: 14 }}>Save Profile Changes</Text>
                )}
              </Pressable>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Change Password</Text>
              <TextInput
                placeholder="New password (min 8 characters)"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                value={newPassword}
                onChangeText={setNewPassword}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
              />
              {pwErr ? <Text style={{ color: colors.danger, fontSize: 12 }}>{pwErr}</Text> : null}
              {pwMsg ? <Text style={{ color: colors.accent, fontSize: 12 }}>{pwMsg}</Text> : null}
              <Pressable
                onPress={handlePassword}
                disabled={pwBusy || newPassword.length < 8}
                style={[styles.outlineBtn, { borderColor: colors.border, opacity: pwBusy || newPassword.length < 8 ? 0.5 : 1 }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                  {pwBusy ? 'Updating...' : 'Update Password'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.name, { color: colors.text }]}>Guest Preview</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Sign in with your SharpMind account to sync your class, board, study sessions, and live focus rooms across Web, Desktop &amp; Android.
            </Text>
            <Pressable
              onPress={() => router.push('/login')}
              style={[styles.primaryBtn, { backgroundColor: colors.primaryBg }]}
            >
              <Text style={{ color: colors.primaryFg, fontWeight: '800', fontSize: 14 }}>Sign In / Create Account</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>Light Mode</Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Current: {mode}</Text>
            </View>
            <Switch
              value={mode === 'light'}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.surfaceAlt, true: colors.accent }}
              thumbColor="#ffffff"
              ios_backgroundColor={colors.surfaceAlt}
            />
          </View>
        </View>

        {user ? (
          <Pressable
            onPress={async () => {
              await signOut();
              router.replace('/login');
            }}
            style={[styles.btn, { borderColor: colors.danger, backgroundColor: `${colors.danger}18` }]}
          >
            <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 15 }}>Sign Out</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 14, paddingBottom: 36 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, fontWeight: '800' },
  card: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800' },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 0.9, marginTop: 2 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  primaryBtn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  outlineBtn: { borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: 'center' },
  btn: { borderWidth: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
});
