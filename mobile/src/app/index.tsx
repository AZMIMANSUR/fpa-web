import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, colors, ErrorBox, Label, StatusPill } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateTime, rupiah } from '@/lib/format';
import type { FpaList, FpaListItem, FpaStatus } from '@/lib/types';
import { useApi } from '@/lib/useApi';

const PAGE = 30;
/** Daftar FPA diperbarui otomatis setiap 30 detik selama layar ini terbuka */
const POLL_MS = 30_000;
const TABS: { key: FpaStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Disetujui' },
  { key: 'rejected', label: 'Ditolak' },
];

function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Satu baris info orang di kartu: yang memutuskan, atau yang sedang mereview. */
function peopleNote(item: FpaListItem) {
  const decider = item.people.find((p) => p.action);
  if (decider) {
    const verb = decider.action === 'APPROVE' ? 'Disetujui' : 'Ditolak';
    const reason = decider.action === 'REJECT' && decider.notes ? `: ${decider.notes}` : ` · ${dateTime(decider.actionAt)}`;
    return { people: [decider], text: `${verb} oleh ${decider.name}${reason}` };
  }
  const reviewing = item.people.filter((p) => p.openedAt && !p.action);
  if (reviewing.length) {
    return {
      people: reviewing,
      text: `Sedang direview: ${reviewing.map((p) => p.name).join(', ')} · butuh 1 persetujuan`,
    };
  }
  return { people: [], text: 'Belum dibuka approver · butuh 1 persetujuan' };
}

function FpaCard({ item, onPress }: { item: FpaListItem; onPress: () => void }) {
  const note = peopleNote(item);
  const asset = [item.policeNo, item.assetName].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`FPA ${item.code}, ${item.status}, grand total ${rupiah(item.grandTotal)}`}
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
    >
      <View style={s.cardTop}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.code}>{item.code}</Text>
          {asset ? <Text style={s.asset}>{asset}</Text> : null}
        </View>
        <StatusPill status={item.status} />
      </View>
      <Text style={s.counts}>
        {item.itemCount} item · {item.pcs} pcs · {item.feeCount} jasa
      </Text>
      <View style={[s.note, item.status === 'pending' && { backgroundColor: '#FFF8EF' }]}>
        {note.people.length ? (
          <View style={{ flexDirection: 'row' }}>
            {note.people.slice(0, 3).map((p, i) => (
              <Avatar key={p.userId} initials={p.initials} size={26} overlap={i > 0} />
            ))}
          </View>
        ) : null}
        <Text style={s.noteText} numberOfLines={2}>
          {note.text}
        </Text>
      </View>
      <View style={s.totals}>
        <View style={s.total}>
          <Label>Spare part</Label>
          <Text style={s.totalValue}>{rupiah(item.spareParts)}</Text>
        </View>
        <View style={s.total}>
          <Label>Biaya tambahan</Label>
          <Text style={s.totalValue}>{rupiah(item.fees)}</Text>
        </View>
        <View style={[s.total, { alignItems: 'flex-end' }]}>
          <Label>Grand total</Label>
          <Text style={[s.totalValue, { fontSize: 14, fontWeight: '700' }]}>{rupiah(item.grandTotal)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function FpaListScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState<FpaStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [extra, setExtra] = useState<FpaListItem[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const status = tab === 'all' ? undefined : tab;
  // Jumlah baris yang sedang tampil: pembaruan otomatis mengambil sebanyak itu
  // supaya daftar tidak "mengecil" kembali ke halaman pertama saat sudah di-scroll.
  const shownRef = useRef(PAGE);
  useEffect(() => {
    shownRef.current = PAGE;
  }, [status, q]);
  const { data, error, loading, reload, updatedAt } = useApi<FpaList>(
    () => api.listFpa({ status, q, limit: Math.min(100, Math.max(PAGE, shownRef.current)) }),
    [status, q],
    { pollMs: POLL_MS },
  );

  useEffect(() => setExtra([]), [data]);

  const items = data ? [...data.items, ...extra] : [];
  shownRef.current = Math.max(PAGE, items.length);
  const total = data ? (tab === 'all' ? data.counts.all : data.counts[tab]) : 0;

  const loadMore = useCallback(async () => {
    if (!data || loadingMore || items.length >= total) return;
    setLoadingMore(true);
    try {
      const more = await api.listFpa({ status, q, limit: PAGE, offset: items.length });
      setExtra((e) => [...e, ...more.items]);
    } catch (e) {
      if (!(e instanceof ApiError)) throw e;
    } finally {
      setLoadingMore(false);
    }
  }, [data, loadingMore, items.length, total, status, q]);

  async function refresh() {
    setRefreshing(true);
    await reload(true);
    setRefreshing(false);
  }

  return (
    <SafeAreaView edges={['top']} style={s.root}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <View style={{ gap: 2, flex: 1 }}>
            <Text style={s.kicker}>Persetujuan Spare Part</Text>
            <Text style={s.title}>Daftar FPA</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Keluar dari akun ${user?.name ?? ''}`}
            onPress={() => {
              const msg = `Anda masuk sebagai ${user?.name ?? ''}.`;
              // Alert dengan tombol tidak tampil di browser: pakai dialog bawaan browser
              if (Platform.OS === 'web') {
                if (window.confirm(`Keluar?\n${msg}`)) void signOut();
                return;
              }
              Alert.alert('Keluar?', msg, [
                { text: 'Batal', style: 'cancel' },
                { text: 'Keluar', style: 'destructive', onPress: () => void signOut() },
              ]);
            }}
            style={s.me}
          >
            <Avatar initials={user?.initials ?? '?'} size={40} />
          </Pressable>
        </View>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Cari kode FPA, nopol, nama atau nomor part"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Cari FPA"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={s.search}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabs}>
          {TABS.map((t) => {
            const on = tab === t.key;
            const n = data?.counts[t.key];
            return (
              <Pressable
                key={t.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setTab(t.key)}
                style={[s.tab, on && s.tabOn]}
              >
                <Text style={[s.tabText, on && { color: '#FFFFFF' }]}>
                  {t.label}
                  {n !== undefined ? ` (${n})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {error && !data ? (
        <ErrorBox message={error} onRetry={() => reload()} />
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={s.list}
          ListHeaderComponent={
            <View style={s.listHead}>
              <Text style={s.count}>{loading && !data ? 'Memuat…' : `${total} FPA`}</Text>
              <Text style={s.order}>
                {updatedAt ? `Diperbarui ${String(updatedAt.getHours()).padStart(2, '0')}.${String(updatedAt.getMinutes()).padStart(2, '0')}` : 'Terbaru di atas'}
              </Text>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator color={colors.ink} style={{ marginTop: 32 }} />
            ) : (
              <Text style={s.empty}>{q ? 'Tidak ada FPA yang cocok dengan pencarian.' : 'Belum ada FPA di sini.'}</Text>
            )
          }
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.ink} style={{ margin: 16 }} /> : undefined}
          renderItem={({ item }) => (
            <FpaCard item={item} onPress={() => router.push({ pathname: '/fpa/[id]', params: { id: item.id } })} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.surface, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  kicker: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink },
  me: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  search: { height: 44, borderRadius: 12, backgroundColor: colors.bg, paddingHorizontal: 14, fontSize: 15, color: colors.ink },
  tabs: { gap: 8 },
  tab: { height: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, justifyContent: 'center' },
  tabOn: { backgroundColor: colors.dark, borderColor: colors.dark },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.inkSoft },
  list: { padding: 16, paddingBottom: 32 },
  listHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  count: { fontSize: 13, fontWeight: '600', color: colors.muted },
  order: { fontSize: 12, color: colors.muted },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 32, fontSize: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  cardTop: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  code: { fontSize: 15, fontWeight: '700', color: colors.ink },
  asset: { fontSize: 12, color: colors.muted },
  counts: { fontSize: 13, color: colors.inkSoft },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, backgroundColor: '#F6F7F9' },
  noteText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.inkSoft },
  totals: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.lineSoft, paddingTop: 12, gap: 8 },
  total: { flex: 1, gap: 2 },
  totalValue: { fontSize: 13, fontWeight: '600', color: colors.ink },
});
