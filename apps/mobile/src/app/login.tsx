import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.brand, { color: colors.accent }]}>SHARPMIND</Text>
          <Text style={[styles.title, { color: colors.text }]}>Welcome back</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>Sign in with the same account you use on web & desktop.</Text>

          <TextInput
            placeholder="Email address"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />

          <Link href="/forgot-password" style={{ alignSelf: 'flex-end', color: colors.accent, fontSize: 12, fontWeight: '700' }}>
            Forgot password?
          </Link>

          {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : null}

          <Pressable
            onPress={submit}
            disabled={busy || !email || !password}
            style={[styles.btn, { backgroundColor: colors.primaryBg, opacity: busy || !email || !password ? 0.5 : 1 }]}
          >
            {busy ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={[styles.btnText, { color: colors.primaryFg }]}>Sign In</Text>}
          </Pressable>

          <Link href="/signup" style={[styles.link, { color: colors.textMuted }]}>
            New to SharpMind? <Text style={{ color: colors.text, fontWeight: '700' }}>Create account</Text>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  card: { borderWidth: 1, borderRadius: 22, padding: 24, gap: 12 },
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  title: { fontSize: 28, fontWeight: '800' },
  sub: { fontSize: 14, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  err: { fontSize: 13, fontWeight: '600' },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  btnText: { fontSize: 15, fontWeight: '800' },
  link: { textAlign: 'center', fontSize: 13, marginTop: 8 },
});
