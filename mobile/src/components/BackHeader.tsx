import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './ui';

export function BackHeader({
  title,
  kicker,
  right,
  onBack,
}: {
  title: string;
  kicker?: string;
  right?: ReactNode;
  onBack: () => void;
}) {
  return (
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={onBack} style={s.back}>
        <Text style={s.backText}>‹</Text>
      </Pressable>
      <View style={{ flex: 1, gap: 2 }}>
        {kicker ? <Text style={s.kicker}>{kicker}</Text> : null}
        <Text style={s.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 32, color: colors.ink, marginTop: -4 },
  kicker: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
