import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from '@/components/BackHeader';
import { Avatar, Button, Card, colors, ErrorBox, Label, Loading, Pill, PoPill, StatusPill } from '@/components/ui';
import { api } from '@/lib/api';
import { date, dateTime, qty, rupiah, signedRupiah } from '@/lib/format';
import type { FpaDetail } from '@/lib/types';
import { useApi } from '@/lib/useApi';

function ApproverSection({ fpa }: { fpa: FpaDetail }) {
  const a = fpa.approver;
  const right =
    fpa.status === 'pending' ? 'Butuh 1 persetujuan' : fpa.status === 'approved' ? 'Selesai · disetujui' : 'Selesai · ditolak';
  return (
    <Card style={{ gap: 12 }}>
      <View style={s.rowBetween}>
        <Text style={s.h2}>Approver</Text>
        <Text style={s.mutedSmall}>{right}</Text>
      </View>
      {a ? (
        <View style={s.person}>
          <Avatar
            initials={a.initials}
            ring={a.state === 'reviewing' ? colors.pending : a.state === 'approved' ? colors.blue : colors.red}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.personName}>{a.name}</Text>
            <Text style={s.mutedSmall}>
              {[a.job, a.state === 'reviewing' ? `membuka ${dateTime(a.openedAt)}` : dateTime(a.actionAt)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
          {a.state === 'reviewing' ? (
            <Pill label="Sedang review" bg={colors.pendingBg} fg={colors.pending} small />
          ) : a.state === 'approved' ? (
            <Pill label="Disetujui" bg={colors.blueBg} fg={colors.blue} small />
          ) : (
            <Pill label="Ditolak" bg={colors.redBg} fg={colors.red} small />
          )}
        </View>
      ) : (
        <Text style={s.text}>Belum ada approver yang membuka FPA ini. Cukup 1 approver yang menyetujui atau menolak.</Text>
      )}
    </Card>
  );
}

function ResultBanner({ fpa }: { fpa: FpaDetail }) {
  const a = fpa.approver;
  if (fpa.status === 'pending' || !a) return null;
  const rejected = fpa.status === 'rejected';
  return (
    <View style={[s.banner, rejected ? s.bannerRed : s.bannerBlue]}>
      <Avatar initials={a.initials} ring={rejected ? colors.red : colors.blue} size={36} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[s.bannerTitle, { color: rejected ? '#7F1D1D' : '#1E3A8A' }]}>
          {rejected ? 'Ditolak' : 'Disetujui'} oleh {a.name}
        </Text>
        {a.notes ? <Text style={s.text}>{a.notes}</Text> : null}
        <Text style={s.mutedSmall}>{dateTime(a.actionAt)}</Text>
      </View>
    </View>
  );
}

export default function FpaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<'parts' | 'fees'>('parts');
  // Diperbarui otomatis setiap 20 detik: jika approver lain sudah menyetujui/menolak,
  // status berubah dan tombol Setujui/Tolak hilang tanpa perlu keluar-masuk layar.
  const { data: fpa, error, loading, reload } = useApi(() => api.getFpa(id), [id], { pollMs: 20_000 });

  // Catat bahwa approver ini membuka FPA (status "Sedang review")
  useEffect(() => {
    if (fpa?.status === 'pending') {
      api.openFpa(id).catch(() => undefined);
    }
  }, [id, fpa?.status]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (loading && !fpa) return <Loading />;
  if (!fpa) {
    return (
      <SafeAreaView style={s.root}>
        <BackHeader title="Detail FPA" onBack={back} />
        <ErrorBox message={error ?? 'FPA tidak ditemukan'} onRetry={() => reload()} />
      </SafeAreaView>
    );
  }

  const po = fpa.poSummary;
  const asset = [fpa.policeNo, fpa.assetName].filter(Boolean);

  return (
    <SafeAreaView edges={['top']} style={s.root}>
      <BackHeader kicker="Persetujuan Spare Part" title={fpa.code} onBack={back} right={<StatusPill status={fpa.status} />} />

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator contentContainerStyle={s.content}>
        <ResultBanner fpa={fpa} />

        <View style={s.dark}>
          <View style={{ gap: 4 }}>
            <Text style={s.darkLabel}>Grand total</Text>
            <Text style={s.grand}>{rupiah(fpa.grandTotal)}</Text>
          </View>
          <View style={s.darkRow}>
            <View style={s.darkCell}>
              <Text style={s.darkLabel}>
                Spare part ({fpa.itemCount} item, {fpa.pcs} pcs)
              </Text>
              <Text style={s.darkValue}>{rupiah(fpa.spareParts)}</Text>
            </View>
            <View style={s.darkCell}>
              <Text style={s.darkLabel}>Biaya tambahan ({fpa.feeCount} jasa)</Text>
              <Text style={s.darkValue}>{rupiah(fpa.feesTotal)}</Text>
            </View>
          </View>
        </View>

        {asset.length || fpa.poolName ? (
          <Card style={s.grid2}>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Unit</Label>
              <Text style={s.value}>{asset[0] ?? '-'}</Text>
              {asset[1] ? <Text style={s.mutedSmall}>{asset[1]}</Text> : null}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Pool</Label>
              <Text style={s.value}>{fpa.poolName ?? '-'}</Text>
              {fpa.inDate ? <Text style={s.mutedSmall}>Masuk {date(fpa.inDate)}</Text> : null}
            </View>
          </Card>
        ) : null}

        <Card style={{ gap: 12 }}>
          <Text style={s.h2}>Perbandingan dengan harga PO</Text>
          <View style={s.grid3}>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Maintenance{po.none ? '*' : ''}</Label>
              <Text style={s.value}>{rupiah(po.maintenanceWithPo)}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Label>Harga PO</Label>
              <Text style={s.value}>{rupiah(po.poTotal)}</Text>
            </View>
            <View style={{ flex: 1, gap: 2, alignItems: 'flex-end' }}>
              <Label>Selisih</Label>
              <Text style={[s.value, { fontWeight: '700', color: po.diff > 0 ? colors.red : po.diff < 0 ? colors.blue : colors.ink }]}>
                {signedRupiah(po.diff)}
              </Text>
            </View>
          </View>
          <View style={s.pills}>
            {po.below ? <Pill label={`${po.below} di bawah PO`} bg={colors.blueBg} fg={colors.blue} /> : null}
            {po.above ? <Pill label={`${po.above} di atas PO`} bg={colors.redBg} fg={colors.red} /> : null}
            {po.equal ? <Pill label={`${po.equal} sesuai PO`} bg={colors.greyBg} fg={colors.ink} /> : null}
            {po.none ? <Pill label={`${po.none} tanpa PO`} bg={colors.greyBg} fg={colors.inkSoft} /> : null}
          </View>
          {po.none ? <Text style={s.mutedSmall}>*Hanya item yang punya harga PO.</Text> : null}
        </Card>

        <ApproverSection fpa={fpa} />

        <View style={[s.cardFlat]}>
          <View style={s.tabs} accessibilityRole="tablist">
            {(['parts', 'fees'] as const).map((t) => {
              const on = tab === t;
              return (
                <Pressable
                  key={t}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTab(t)}
                  style={[s.tab, on && s.tabOn]}
                >
                  <Text style={[s.tabText, on && { color: colors.ink }]}>
                    {t === 'parts' ? `Spare part (${fpa.items.length})` : `Biaya tambahan (${fpa.fees.length})`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'parts' ? (
            <>
              <Text style={s.caption}>Item gudang (internal) tidak ditampilkan.</Text>
              {fpa.items.map((it, index) => (
                <Pressable
                  key={it.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/fpa/[id]/items', params: { id, index: String(index) } })}
                  style={({ pressed }) => [s.itemRow, pressed && { backgroundColor: colors.bg }]}
                >
                  <View style={s.rowBetween}>
                    <Text style={s.itemName}>{it.name}</Text>
                    <PoPill status={it.poStatus} small />
                  </View>
                  <View style={s.rowBetween}>
                    <Text style={s.mutedSmall}>
                      {[it.partNumber, `${qty(it.quantity, it.uom)} × ${rupiah(it.price)}`].filter(Boolean).join(' · ')}
                    </Text>
                    <Text style={s.itemTotal}>{rupiah(it.total)}</Text>
                  </View>
                </Pressable>
              ))}
            </>
          ) : fpa.fees.length ? (
            fpa.fees.map((f) => (
              <View key={f.id} style={[s.itemRow, s.rowBetween]}>
                <Text style={[s.itemName, { flex: 1 }]}>{f.description || 'Biaya jasa'}</Text>
                <Text style={s.itemTotal}>{rupiah(f.amount)}</Text>
              </View>
            ))
          ) : (
            <Text style={[s.caption, { paddingBottom: 16 }]}>Tidak ada biaya tambahan.</Text>
          )}
        </View>
      </ScrollView>

      {fpa.canAct ? (
        <SafeAreaView edges={['bottom']} style={s.actions}>
          <Button
            title="Tolak"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/fpa/[id]/reject', params: { id } })}
          />
          <Button
            title="Setujui"
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/fpa/[id]/approve', params: { id } })}
          />
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  dark: { backgroundColor: colors.dark, borderRadius: 20, padding: 20, gap: 16 },
  darkLabel: { fontSize: 12, color: colors.darkMuted },
  grand: { fontSize: 34, fontWeight: '700', color: '#FFFFFF' },
  darkRow: { flexDirection: 'row', gap: 8 },
  darkCell: { flex: 1, backgroundColor: colors.darkSoft, borderRadius: 12, padding: 12, gap: 4 },
  darkValue: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  grid2: { flexDirection: 'row', gap: 8 },
  grid3: { flexDirection: 'row', gap: 8 },
  h2: { fontSize: 15, fontWeight: '700', color: colors.ink },
  value: { fontSize: 14, fontWeight: '600', color: colors.ink },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  text: { fontSize: 13, lineHeight: 19, color: colors.inkSoft },
  mutedSmall: { fontSize: 12, color: colors.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  personName: { fontSize: 14, fontWeight: '600', color: colors.ink },
  banner: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  bannerRed: { backgroundColor: colors.redBg, borderColor: '#F3C1BC' },
  bannerBlue: { backgroundColor: colors.blueBg, borderColor: '#C7D7FB' },
  bannerTitle: { fontSize: 14, fontWeight: '700' },
  cardFlat: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.ink },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  caption: { fontSize: 12, color: colors.muted, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  itemRow: { paddingHorizontal: 16, paddingVertical: 14, gap: 8, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  itemName: { fontSize: 14, fontWeight: '600', color: colors.ink, flexShrink: 1 },
  itemTotal: { fontSize: 14, fontWeight: '700', color: colors.ink },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
});
