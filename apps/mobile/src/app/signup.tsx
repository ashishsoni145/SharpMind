import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

export default function SignupScreen() {
  const { colors } = useTheme();
  const { signUp, verifySignupOtp } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const submitForm = async () => {
    setError('');
    setMsg('');
    setBusy(true);
    try {
      await signUp(email, password, fullName);
      setStep('otp');
      setMsg('Enter the 8-digit verification code sent to your email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async () => {
    setError('');
    setBusy(true);
    try {
      await verifySignupOtp(email, otp);
      router.replace('/(tabs)/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.brand, { color: colors.accent }]}>SHARPMIND</Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {step === 'form' ? 'Create account' : 'Verify email'}
          </Text>

          {step === 'form' ? (
            <>
              <TextInput
                placeholder="Full name"
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
              />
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
                placeholder="Password (min 8 chars)"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
              />
            </>
          ) : (
            <>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>{email.trim().toLowerCase()}</Text>
              <TextInput
                placeholder="8-digit verification code"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={8}
                value={otp}
                onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 8))}
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surfaceAlt, letterSpacing: 4, textAlign: 'center', fontWeight: '800' }]}
              />
            </>
          )}

          {error ? <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text> : null}
          {msg ? <Text style={{ color: colors.accent, fontSize: 13 }}>{msg}</Text> : null}

          <Pressable
            onPress={step === 'form' ? submitForm : submitOtp}
            disabled={busy || (step === 'form' ? !email || password.length < 8 : otp.length < 6)}
            style={[
              styles.btn,
              {
                backgroundColor: colors.primaryBg,
                opacity: busy || (step === 'form' ? !email || password.length < 8 : otp.length < 6) ? 0.5 : 1,
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.primaryFg} />
            ) : (
              <Text style={[styles.btnText, { color: colors.primaryFg }]}>
                {step === 'form' ? 'Sign Up' : 'Verify & Continue'}
              </Text>
            )}
          </Pressable>

          <Link href="/login" style={[styles.link, { color: colors.textMuted }]}>
            Already have an account? <Text style={{ color: colors.text, fontWeight: '700' }}>Sign in</Text>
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
  title: { fontSize: 28, fontWeight: '800', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  btnText: { fontSize: 15, fontWeight: '800' },
  link: { textAlign: 'center', fontSize: 13, marginTop: 8 },
});
