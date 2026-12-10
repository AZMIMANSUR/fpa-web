import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, colors } from '@/components/ui';
import { authMessage, useAuth } from '@/lib/auth';
import { countdown, toE164 } from '@/lib/format';

const LENGTH = 6;
const RESEND_SECONDS = 60;

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function maskPhone(phone?: string): string {
  if (!phone) return 'nomor HP Anda';
  const d = phone.replace(/\D/g, '');
  if (d.length < 8) return phone;
  return `+${d.slice(0, 2)} ${d.slice(2, 5)} •••• ${d.slice(-4)}`;
}

function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Batal dan kembali ke login" onPress={onPress} style={s.back}>
        <Text style={s.backText}>‹</Text>
      </Pressable>
    </View>
  );
}

/** Login pertama: daftarkan nomor HP untuk menerima OTP. */
function EnrollPhone() {
  const { enrollPhone, signOut } = useAuth();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const digits = phone.replace(/\D/g, '');
  const valid = digits.length >= 9 && digits.length <= 15;

  async function submit() {
    if (!valid || loading) return;
    setLoading(true);
    setError(null);
    try {
      await enrollPhone(toE164(phone));
    } catch (e) {
      setError(authMessage(e));
      setLoading(false);
    }
  }

  return (
    <>
      <BackButton onPress={() => void signOut()} />
      <View style={s.body}>
        <Text style={s.title}>Daftarkan nomor HP</Text>
        <Text style={s.text}>
          Ini login pertama Anda di aplikasi ini. Kode OTP akan dikirim lewat WhatsApp ke nomor ini setiap kali login.
        </Text>
        <View style={{ gap: 8 }}>
          <Text style={s.label} nativeID="lbl-phone">
            Nomor HP (WhatsApp)
          </Text>
          <TextInput
            accessibilityLabelledBy="lbl-phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder="0812 3456 7890"
            placeholderTextColor={colors.faint}
            style={s.input}
            returnKeyType="send"
            onSubmitEditing={submit}
          />
        </View>
        {error ? (
          <Text style={s.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <View style={s.footer}>
          <Button title="Kirim kode" onPress={submit} disabled={!valid} loading={loading} />
        </View>
      </View>
    </>
  );
}

/** Masukkan kode OTP dari Supabase MFA (WhatsApp / SMS). */
function VerifyCode() {
  const { mfa, sendCode, verifyCode, signOut, notice } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const inputRef = useRef<TextInputInstance>(null);
  const now = useNow();

  // autoFocus sering diabaikan Android saat layar baru dibuka: fokuskan setelah transisi selesai
  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), Platform.OS === 'android' ? 450 : 150);
    return () => clearTimeout(t);
  }, []);

  const sentAt = mfa?.sentAt;
  const waitLeft = sentAt ? Math.max(0, Math.ceil(RESEND_SECONDS - (now - sentAt) / 1000)) : 0;
  const channel = mfa?.channel ?? 'whatsapp';
  const other = channel === 'whatsapp' ? 'sms' : 'whatsapp';
  const display = mfa?.mode === 'display';
  const displayCode = mfa?.displayCode;

  async function verify(value: string) {
    if (value.length !== LENGTH || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      // Berhasil -> sesi naik ke aal2, guard di _layout membuka Daftar FPA
      await verifyCode(value);
    } catch (e) {
      setError(authMessage(e));
      setCode('');
      setVerifying(false);
      inputRef.current?.focus();
    }
  }

  async function send(ch: 'whatsapp' | 'sms') {
    setSending(true);
    setError(null);
    try {
      await sendCode(ch);
      setCode('');
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setSending(false);
    }
  }

  function onChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, LENGTH);
    setCode(digits);
    if (error) setError(null);
    if (digits.length === LENGTH) void verify(digits);
  }

  const message = error ?? (!sentAt || (display && mfa?.kind !== 'whatsapp' && !displayCode) ? notice : null);

  return (
    <>
      <BackButton onPress={() => void signOut()} />
      <View style={s.body}>
        <Text style={s.title}>Masukkan kode OTP</Text>
        {display && mfa?.kind !== 'whatsapp' ? (
          <>
            <Text style={s.text}>Masukkan kode 6 digit di bawah ini. Kode berlaku 5 menit.</Text>
            <View style={s.codeCard} accessibilityLabel={displayCode ? `Kode OTP ${displayCode.split('').join(' ')}` : undefined}>
              <Text style={s.codeLabel}>Kode OTP Anda</Text>
              <Text style={s.codeValue} selectable>
                {displayCode ?? '— — — — — —'}
              </Text>
              <Text style={s.codeNote}>Mode sementara: kode ditampilkan di layar, belum dikirim lewat WhatsApp.</Text>
              {displayCode ? (
                <Button title="Isi otomatis" variant="link" onPress={() => onChange(displayCode)} disabled={verifying} />
              ) : null}
            </View>
          </>
        ) : display ? (
          <Text style={s.text}>
            {sentAt ? 'Kode 6 digit dikirim lewat WhatsApp ke ' : 'Kode akan dikirim lewat WhatsApp ke '}
            <Text style={s.strong}>{mfa?.destination ?? 'nomor HP Anda'}</Text>. Kode berlaku 5 menit.
          </Text>
        ) : (
          <Text style={s.text}>
            {sentAt ? 'Kode 6 digit dikirim lewat ' : 'Kode akan dikirim lewat '}
            {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} ke <Text style={s.strong}>{maskPhone(mfa?.phone)}</Text>.
          </Text>
        )}

        {/*
          Kolom input asli diletakkan MENUTUPI 6 kotak (bukan input 1x1 tersembunyi):
          di Android, input yang terlalu kecil / opacity 0 tidak bisa difokuskan sehingga
          keyboard tidak muncul. Ketukan pada kotak langsung mengenai input ini.
        */}
        <View style={s.otpWrap}>
          <View style={s.boxes} pointerEvents="none">
            {Array.from({ length: LENGTH }).map((_, i) => {
              const d = code[i] ?? '';
              const active = i === code.length;
              return (
                <View key={i} style={[s.box, d ? s.boxFilled : null, active ? s.boxActive : null]}>
                  <Text style={s.digit}>{d}</Text>
                </View>
              );
            })}
          </View>
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={onChange}
            keyboardType="number-pad"
            inputMode="numeric"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            importantForAutofill="yes"
            maxLength={LENGTH}
            showSoftInputOnFocus
            caretHidden
            contextMenuHidden={false}
            selectionColor="transparent"
            underlineColorAndroid="transparent"
            accessibilityLabel="Kode OTP 6 digit"
            style={s.otpInput}
          />
        </View>

        {message ? (
          <Text style={s.error} accessibilityLiveRegion="polite">
            {message}
          </Text>
        ) : null}

        <View style={s.links}>
          {waitLeft > 0 ? (
            <Text style={s.muted}>
              {display ? 'Minta kode baru dalam ' : 'Kirim ulang kode dalam '}
              <Text style={s.strong}>{countdown(waitLeft)}</Text>
            </Text>
          ) : (
            <Button
              title={display ? 'Minta kode baru' : sentAt ? 'Kirim ulang kode' : 'Kirim kode'}
              variant="link"
              loading={sending}
              onPress={() => send(channel)}
            />
          )}
          {!display ? (
            <Button
              title={other === 'sms' ? 'Kirim lewat SMS' : 'Kirim lewat WhatsApp'}
              variant="link"
              disabled={waitLeft > 0 || sending}
              onPress={() => send(other)}
            />
          ) : null}
        </View>

        <View style={s.footer}>
          <Button title="Verifikasi" onPress={() => verify(code)} disabled={code.length !== LENGTH} loading={verifying} />
        </View>
      </View>
    </>
  );
}

export default function OtpScreen() {
  const { mfa } = useAuth();
  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {mfa?.mode === 'enroll' ? <EnrollPhone /> : <VerifyCode />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { paddingHorizontal: 16, paddingTop: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 32, color: colors.ink, marginTop: -4 },
  body: { flex: 1, paddingHorizontal: 24, paddingBottom: 24, gap: 20 },
  title: { fontSize: 26, fontWeight: '700', color: colors.ink },
  text: { fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink },
  input: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, fontSize: 16, color: colors.ink },
  strong: { fontWeight: '700', color: colors.ink },
  boxes: { flexDirection: 'row', gap: 8 },
  box: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { backgroundColor: '#FFFFFF', borderColor: colors.border },
  boxActive: { borderColor: colors.ink },
  digit: { fontSize: 24, fontWeight: '700', color: colors.ink },
  codeCard: { backgroundColor: colors.pendingBg, borderWidth: 1, borderColor: '#F6D2A8', borderRadius: 16, padding: 16, gap: 6 },
  codeLabel: { fontSize: 12, fontWeight: '600', color: colors.pending },
  codeValue: { fontSize: 34, fontWeight: '700', letterSpacing: 8, color: colors.ink },
  codeNote: { fontSize: 12, lineHeight: 17, color: '#7A3006' },
  otpWrap: { position: 'relative' },
  // Menutupi seluruh kotak. Teks transparan; opacity tidak 0 agar Android tetap mau fokus.
  otpInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 16,
    opacity: Platform.OS === 'android' ? 0.02 : 0.011,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  error: { color: colors.red, fontSize: 14 },
  links: { gap: 2 },
  muted: { fontSize: 14, color: colors.muted, minHeight: 44, paddingTop: 12 },
  footer: { marginTop: 'auto' },
});
