import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    setMsg('');
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setMsg('Password reset link sent. Check your inbox (and spam folder).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.brand, { color: colors.accent }]}>SHARPMIND</Text>
          <Text style={[styles.title, { color: colors.text }]}>Reset password</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Enter your account email and we will send a password recovery link.
          </Text>
          <TextInput
            placeholder="Email address"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
          />
          {error ? <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text> : null}
          {msg ? <Text style={{ color: colors.accent, fontSize: 13 }}>{msg}</Text> : null}
          <Pressable
            onPress={submit}
            disabled={busy || !email}
            style={[styles.btn, { backgroundColor: colors.primaryBg, opacity: busy || !email ? 0.5 : 1 }]}
          >
            {busy ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={[styles.btnText, { color: colors.primaryFg }]}>Send Reset Link</Text>}
          </Pressable>
          <Link href="/login" style={[styles.link, { color: colors.textMuted }]}>
            Back to <Text style={{ color: colors.text, fontWeight: '700' }}>Sign in</Text>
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
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  btnText: { fontSize: 15, fontWeight: '800' },
  link: { textAlign: 'center', fontSize: 13, marginTop: 8 },
});
