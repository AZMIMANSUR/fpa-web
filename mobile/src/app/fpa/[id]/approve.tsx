import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CostSummary, priceWarning, Warning } from '@/components/DecisionSummary';
import { SheetContainer } from '@/components/SheetContainer';
import { Button, colors, ErrorBox, Loading } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useApi } from '@/lib/useApi';

export default function ApproveSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: fpa, error, loading, reload } = useApi(() => api.getFpa(id), [id]);
  const [notes, setNotes] = useState('');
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

  const warning = priceWarning(fpa);

  async function confirm() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.approve(id, notes.trim() || undefined);
      router.back();
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : 'Gagal menyetujui FPA');
      setSubmitting(false);
    }
  }

  return (
    <SheetContainer>
    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 6 }}>
        <Text style={s.title}>Setujui FPA ini?</Text>
        <Text style={s.text}>
          {fpa.code} langsung berstatus Disetujui. Cukup 1 approver, jadi approver lain tidak perlu menindaklanjuti.
        </Text>
      </View>
      <CostSummary fpa={fpa} />
      {warning ? <Warning text={warning} /> : null}
      <View style={{ gap: 8 }}>
        <Text style={s.label} nativeID="lbl-notes">
          Catatan (opsional)
        </Text>
        <TextInput
          accessibilityLabelledBy="lbl-notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={1000}
          placeholder="Tambahkan catatan untuk tim maintenance"
          placeholderTextColor={colors.faint}
          style={s.textarea}
        />
      </View>
      {submitError ? <Text style={s.error}>{submitError}</Text> : null}
      {!fpa.canAct ? <Text style={s.error}>FPA ini sudah diproses.</Text> : null}
      <View style={s.actions}>
        <Button title="Batal" variant="secondary" style={{ flex: 1 }} onPress={() => router.back()} />
        <Button title="Ya, setujui" style={{ flex: 1 }} loading={submitting} disabled={!fpa.canAct} onPress={confirm} />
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
  textarea: { minHeight: 88, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 15, color: colors.ink, textAlignVertical: 'top' },
  error: { color: colors.red, fontSize: 14 },
  actions: { flexDirection: 'row', gap: 10 },
});
