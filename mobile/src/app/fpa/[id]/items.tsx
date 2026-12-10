import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from '@/components/BackHeader';
import { Button, Card, colors, ErrorBox, Label, Loading, PoPill } from '@/components/ui';
import { api } from '@/lib/api';
import { qty, rupiah, signedRupiah } from '@/lib/format';
import { useApi } from '@/lib/useApi';

function Bar({ label, value, ratio, color }: { label: string; value: string; ratio: number; color: string }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={s.rowBetween}>
        <Text style={s.barLabel}>{label}</Text>
        <Text style={s.barValue}>{value}</Text>
      </View>
      <View style={s.track}>
        <View style={[s.fill, { width: `${Math.round(ratio * 100)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function ItemDetailScreen() {
  const { id, index = '0' } = useLocalSearchParams<{ id: string; index?: string }>();
  const router = useRouter();
  const [i, setI] = useState(() => Math.max(0, Number.parseInt(index, 10) || 0));
  const { data: fpa, error, loading, reload } = useApi(() => api.getFpa(id), [id]);
  const back = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/fpa/[id]', params: { id } }));

  if (loading && !fpa) return <Loading />;
  const items = fpa?.items ?? [];
  const it = items[Math.min(i, items.length - 1)];
  if (!fpa || !it) {
    return (
      <SafeAreaView style={s.root}>
        <BackHeader title="Detail spare part" onBack={back} />
        <ErrorBox message={error ?? 'Item tidak ditemukan'} onRetry={() => reload()} />
      </SafeAreaView>
    );
  }

  const idx = Math.min(i, items.length - 1);
  const hasPo = it.poPrice !== null;
  const max = Math.max(it.total, it.poTotal ?? 0, 1);
  const diffTotal = hasPo ? it.total - (it.poTotal ?? 0) : null;
  const diffColor = diffTotal === null ? colors.muted : diffTotal > 0 ? colors.red : diffTotal < 0 ? colors.blue : colors.ink;

  const lines: [string, string, string?][] = [
    ['Harga maintenance / pcs', rupiah(it.price)],
    ['Harga PO / pcs', hasPo ? rupiah(it.poPrice ?? 0) : 'Belum ada PO', hasPo ? undefined : colors.muted],
    [
      'Selisih / pcs',
      it.diffPerUnit === null ? '—' : signedRupiah(it.diffPerUnit),
      it.diffPerUnit === null ? colors.muted : it.diffPerUnit > 0 ? colors.red : colors.blue,
    ],
    ['Total maintenance', rupiah(it.total)],
  ];

  return (
    <SafeAreaView edges={['top']} style={s.root}>
      <BackHeader kicker={`Item ${idx + 1} dari ${items.length}`} title="Detail spare part" onBack={back} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={s.content}>
        <Card style={{ gap: 12 }}>
          <PoPill status={it.poStatus} />
          <Text style={s.name}>{it.name}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Part number</Label>
              <Text style={s.value}>{it.partNumber ?? '-'}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Qty</Label>
              <Text style={s.value}>{qty(it.quantity, it.uom)}</Text>
            </View>
          </View>
        </Card>

        <Card style={{ gap: 14 }}>
          <Text style={s.h2}>Perbandingan total harga</Text>
          <Bar label="Maintenance" value={rupiah(it.total)} ratio={it.total / max} color={colors.ink} />
          <Bar
            label="PO"
            value={hasPo ? rupiah(it.poTotal ?? 0) : 'Belum ada PO'}
            ratio={(it.poTotal ?? 0) / max}
            color="#8FA9E8"
          />
          <View style={[s.diff, { backgroundColor: diffTotal === null ? colors.greyBg : diffTotal > 0 ? colors.redBg : colors.blueBg }]}>
            <Text style={s.diffLabel}>Selisih total</Text>
            <Text style={[s.diffValue, { color: diffColor }]}>{diffTotal === null ? '—' : signedRupiah(diffTotal)}</Text>
          </View>
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          {lines.map(([k, v, c], n) => (
            <View key={k} style={[s.line, n === lines.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={s.lineKey}>{k}</Text>
              <Text style={[s.lineValue, c ? { color: c } : null]}>{v}</Text>
            </View>
          ))}
        </Card>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={s.actions}>
        <Button title="‹ Sebelumnya" variant="secondary" style={{ flex: 1 }} disabled={idx === 0} onPress={() => setI(idx - 1)} />
        <Button
          title="Berikutnya ›"
          variant="secondary"
          style={{ flex: 1 }}
          disabled={idx === items.length - 1}
          onPress={() => setI(idx + 1)}
        />
      </SafeAreaView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, lineHeight: 25 },
  value: { fontSize: 14, fontWeight: '600', color: colors.ink },
  h2: { fontSize: 15, fontWeight: '700', color: colors.ink },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 13, color: colors.inkSoft },
  barValue: { fontSize: 13, fontWeight: '600', color: colors.ink },
  track: { height: 10, borderRadius: 999, backgroundColor: colors.lineSoft, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 999 },
  diff: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12 },
  diffLabel: { fontSize: 13, fontWeight: '600', color: colors.ink },
  diffValue: { fontSize: 18, fontWeight: '700' },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  lineKey: { fontSize: 13, color: colors.inkSoft },
  lineValue: { fontSize: 13, fontWeight: '600', color: colors.ink },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
