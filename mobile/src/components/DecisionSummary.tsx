import { StyleSheet, Text, View } from 'react-native';
import { formatNumber, rupiah } from '@/lib/format';
import type { FpaDetail } from '@/lib/types';
import { colors } from './ui';

/** Ringkasan biaya untuk dialog setujui / tolak. */
export function CostSummary({ fpa }: { fpa: FpaDetail }) {
  return (
    <View style={s.box}>
      <View style={s.row}>
        <Text style={s.key}>
          Spare part ({fpa.itemCount} item, {fpa.pcs} pcs)
        </Text>
        <Text style={s.val}>{rupiah(fpa.spareParts)}</Text>
      </View>
      {fpa.fees.map((f) => (
        <View key={f.id} style={s.row}>
          <Text style={s.key}>{f.description || 'Biaya jasa'}</Text>
          <Text style={s.val}>{rupiah(f.amount)}</Text>
        </View>
      ))}
      <View style={[s.row, { borderBottomWidth: 0 }]}>
        <Text style={s.totalKey}>Grand total</Text>
        <Text style={s.totalVal}>{rupiah(fpa.grandTotal)}</Text>
      </View>
    </View>
  );
}

/** Kalimat peringatan untuk item di atas harga PO atau tanpa PO; null jika tidak ada. */
export function priceWarning(fpa: FpaDetail): string | null {
  const above = fpa.items
    .filter((i) => i.poStatus === 'above' && i.diffPerUnit !== null)
    .map((i) => `${i.name} Rp ${formatNumber(i.diffPerUnit ?? 0)}/pcs di atas harga PO`);
  const none = fpa.items.filter((i) => i.poStatus === 'none').map((i) => i.name);
  const parts = [...above];
  if (none.length) parts.push(`${none.join(', ')} belum punya harga PO`);
  if (!parts.length) return null;
  return `${parts.join(', dan ')}.`;
}

export function Warning({ text }: { text: string }) {
  return (
    <View style={s.warn} accessibilityRole="alert">
      <Text style={s.warnText}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  key: { fontSize: 13, color: colors.inkSoft, flex: 1 },
  val: { fontSize: 13, fontWeight: '600', color: colors.ink },
  totalKey: { fontSize: 14, fontWeight: '700', color: colors.ink },
  totalVal: { fontSize: 15, fontWeight: '700', color: colors.ink },
  warn: { padding: 12, borderRadius: 14, backgroundColor: colors.pendingBg, borderWidth: 1, borderColor: '#F6D2A8' },
  warnText: { fontSize: 13, lineHeight: 19, color: '#7A3006' },
});
