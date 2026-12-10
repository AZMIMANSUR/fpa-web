import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SheetContainer } from '@/components/SheetContainer';
import { Button, colors, ErrorBox, Loading } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import type { FpaDetail } from '@/lib/types';
import { useApi } from '@/lib/useApi';

/** Alasan cepat yang disusun dari item bermasalah. */
function quickReasons(fpa: FpaDetail): { label: string; text: string }[] {
  const above = fpa.items.filter((i) => i.poStatus === 'above');
  const none = fpa.items.filter((i) => i.poStatus === 'none');
  const out: { label: string; text: string }[] = [];
  if (above.length) {
    out.push({
      label: 'Harga di atas PO',
      text: `Harga ${above.map((i) => i.name).join(', ')} di atas PO. Mohon ajukan ulang dengan harga sesuai PO.`,
    });
  }
  if (none.length) {
    out.push({
      label: 'Item belum ada PO',
      text: `${none.map((i) => i.name).join(', ')} belum punya harga PO. Mohon lengkapi PO terlebih dahulu.`,
    });
  }
  out.push({ label: 'Qty tidak sesuai', text: 'Jumlah item tidak sesuai kebutuhan perbaikan. Mohon cek ulang.' });
  return out;
}

export default function RejectSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: fpa, error, loading, reload } = useApi(() => api.getFpa(id), [id]);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (loading && !fpa) {
    return (
      <SheetContainer>
        <Loading />
      </SheetContainer>
    );
  }
  if (!fpa) {
    return (
      <SheetContainer>
        <ErrorBox message={error ?? 'FPA tidak ditemukan'} onRetry={() => reload()} />
        <Button title="Tutup" variant="link" style={{ alignSelf: 'center' }} onPress={() => router.back()} />
      </SheetContainer>
    );
  }

  const flagged = fpa.items.filter((i) => i.poStatus === 'above' || i.poStatus === 'none');
  const ready = reason.trim().length > 0 && fpa.canAct;

  async function confirm() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.reject(id, reason.trim());
      router.back();
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : 'Gagal menolak FPA');
      setSubmitting(false);
    }
  }

  return (
    <SheetContainer>
    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 6 }}>
        <Text style={s.title}>Tolak FPA ini?</Text>
        <Text style={s.text}>
          {fpa.code} langsung berstatus Ditolak dan dikembalikan ke tim maintenance. Alasan akan ditampilkan ke pengaju.
        </Text>
      </View>

      {flagged.length ? (
        <View style={{ gap: 8 }}>
          <Text style={s.label}>Item yang perlu dicek</Text>
          {flagged.map((i) => (
            <View key={i.id} style={[s.flag, { backgroundColor: i.poStatus === 'above' ? colors.redBg : colors.greyBg }]}>
              <Text style={s.flagName} numberOfLines={1}>
                {i.name}
              </Text>
              <Text style={[s.flagNote, { color: i.poStatus === 'above' ? colors.red : colors.inkSoft }]}>
                {i.poStatus === 'above' ? `+Rp ${formatNumber(i.diffPerUnit ?? 0)}/pcs dari PO` : 'Belum ada PO'}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={s.label}>Alasan cepat</Text>
        <View style={s.chips}>
          {quickReasons(fpa).map((r) => (
            <Pressable key={r.label} accessibilityRole="button" onPress={() => setReason(r.text)} style={s.chip}>
              <Text style={s.chipText}>{r.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={s.label} nativeID="lbl-reason">
          Alasan penolakan <Text style={{ color: colors.red }}>*</Text>
        </Text>
        <TextInput
          accessibilityLabelledBy="lbl-reason"
          value={reason}
          onChangeText={setReason}
          multiline
          maxLength={1000}
          placeholder="Contoh: mohon ajukan ulang dengan harga sesuai PO"
          placeholderTextColor={colors.faint}
          style={s.textarea}
        />
        <Text style={s.hint}>Wajib diisi.</Text>
      </View>

      {submitError ? <Text style={s.error}>{submitError}</Text> : null}
      {!fpa.canAct ? <Text style={s.error}>FPA ini sudah diproses.</Text> : null}
      <View style={s.actions}>
        <Button title="Batal" variant="secondary" style={{ flex: 1 }} onPress={() => router.back()} />
        <Button title="Ya, tolak" variant="danger" style={{ flex: 1 }} loading={submitting} disabled={!ready} onPress={confirm} />
      </View>
    </ScrollView>
    </SheetContainer>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 16, backgroundColor: colors.surface },
  title: { fontSize: 20, fontWeight: '700', color: colors.ink },
  text: { fontSize: 14, lineHeight: 21, color: colors.inkSoft },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink },
  flag: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, padding: 10, borderRadius: 12 },
  flagName: { fontSize: 13, color: colors.ink, flex: 1 },
  flagNote: { fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.ink },
  textarea: { minHeight: 88, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
  hint: { fontSize: 12, color: colors.muted },
  error: { color: colors.red, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10 },
});
