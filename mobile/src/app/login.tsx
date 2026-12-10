import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, colors } from '@/components/ui';
import { authMessage, useAuth } from '@/lib/auth';

export default function LoginScreen() {
  const { signIn, notice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const ready = email.trim() !== '' && password !== '';

  async function submit() {
    if (!ready || loading) return;
    setLoading(true);
    setError(null);
    try {
      // Setelah password benar, guard di _layout otomatis membuka layar OTP
      await signIn(email.trim().toLowerCase(), password);
    } catch (e) {
      setError(authMessage(e));
      setLoading(false);
    }
  }

  const message = error ?? notice;

  return (
    <View style={s.root}>
      <SafeAreaView edges={['top']} style={s.hero}>
        <View style={s.brand}>
          <View style={s.logo}>
            <Text style={s.logoText}>B</Text>
          </View>
          <Text style={s.brandName}>Balrich</Text>
        </View>
        <Text style={s.title}>Masuk untuk menyetujui FPA spare part</Text>
        <Text style={s.subtitle}>Gunakan email dan password akun Balrich Anda.</Text>
      </SafeAreaView>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
          <View style={s.field}>
            <Text style={s.fieldLabel} nativeID="lbl-email">
              Email
            </Text>
            <TextInput
              accessibilityLabelledBy="lbl-email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              placeholder="nama@balrich.co.id"
              placeholderTextColor={colors.faint}
              style={s.input}
            />
          </View>
          <View style={s.field}>
            <Text style={s.fieldLabel} nativeID="lbl-password">
              Password
            </Text>
            <View style={s.passwordRow}>
              <TextInput
                ref={passwordRef}
                accessibilityLabelledBy="lbl-password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={submit}
                placeholder="Password"
                placeholderTextColor={colors.faint}
                style={[s.input, s.passwordInput]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                onPress={() => setShowPassword((v) => !v)}
                style={s.eye}
              >
                <Text style={s.eyeText}>{showPassword ? 'Sembunyikan' : 'Lihat'}</Text>
              </Pressable>
            </View>
          </View>

          {message ? (
            <Text style={s.error} accessibilityLiveRegion="polite">
              {message}
            </Text>
          ) : null}

          <View style={s.footer}>
            <Button title="Masuk" onPress={submit} disabled={!ready} loading={loading} />
            <Text style={s.hint}>Setelah password benar, kode OTP dikirim lewat WhatsApp ke nomor HP Anda.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  hero: { backgroundColor: colors.dark, paddingHorizontal: 24, paddingBottom: 32, gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24, marginBottom: 20 },
  logo: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 20, fontWeight: '800', color: colors.ink },
  brandName: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  title: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', lineHeight: 32 },
  subtitle: { color: colors.darkMuted, fontSize: 14, lineHeight: 21 },
  form: { flexGrow: 1, padding: 24, gap: 18 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: colors.ink },
  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, paddingRight: 104 },
  eye: { position: 'absolute', right: 4, height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  eyeText: { color: colors.blue, fontWeight: '600', fontSize: 14 },
  error: { color: colors.red, fontSize: 14 },
  footer: { marginTop: 'auto', gap: 14, paddingTop: 12 },
  hint: { fontSize: 12, lineHeight: 18, color: colors.muted, textAlign: 'center' },
});
