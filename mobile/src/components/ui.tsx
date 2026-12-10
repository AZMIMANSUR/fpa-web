import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { FpaStatus, PoStatus } from '@/lib/types';

export const colors = {
  bg: '#F3F4F6',
  surface: '#FFFFFF',
  ink: '#14171C',
  inkSoft: '#3A404B',
  muted: '#5B6270',
  faint: '#9AA0AA',
  line: '#E5E7EB',
  lineSoft: '#EEF0F3',
  border: '#D0D4DA',
  dark: '#14171C',
  darkSoft: '#23272F',
  darkMuted: '#B9BEC7',
  pendingBg: '#FFF4E5',
  pending: '#B3470A',
  blueBg: '#EAF1FF',
  blue: '#1D4ED8',
  redBg: '#FDECEC',
  red: '#B42318',
  greyBg: '#F1F2F4',
};

export const fpaStatusLabel: Record<FpaStatus, string> = {
  pending: 'Pending',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const fpaStatusColor: Record<FpaStatus, [string, string]> = {
  pending: [colors.pendingBg, colors.pending],
  approved: [colors.blueBg, colors.blue],
  rejected: [colors.redBg, colors.red],
};

export const poStatusLabel: Record<PoStatus, string> = {
  below: 'Di bawah PO',
  above: 'Di atas PO',
  equal: 'Sesuai PO',
  none: 'Tanpa PO',
};

const poStatusColor: Record<PoStatus, [string, string]> = {
  below: [colors.blueBg, colors.blue],
  above: [colors.redBg, colors.red],
  equal: [colors.greyBg, colors.ink],
  none: [colors.greyBg, colors.inkSoft],
};

export function Pill({ label, bg, fg, small }: { label: string; bg: string; fg: string; small?: boolean }) {
  return (
    <View style={[styles.pill, small && styles.pillSmall, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, small && styles.pillTextSmall, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function StatusPill({ status }: { status: FpaStatus }) {
  const [bg, fg] = fpaStatusColor[status];
  return <Pill label={fpaStatusLabel[status]} bg={bg} fg={fg} />;
}

export function PoPill({ status, small }: { status: PoStatus; small?: boolean }) {
  const [bg, fg] = poStatusColor[status];
  return <Pill label={poStatusLabel[status]} bg={bg} fg={fg} small={small} />;
}

export function Avatar({ initials, ring = colors.ink, size = 40, overlap }: { initials: string; ring?: string; size?: number; overlap?: boolean }) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, borderColor: ring, marginLeft: overlap ? -6 : 0 },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.33 }]}>{initials}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'link';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, variant = 'primary', loading, disabled, style, ...rest }: ButtonProps) {
  const isDisabled = disabled || loading;
  const bg =
    variant === 'primary' ? colors.dark : variant === 'danger' ? colors.red : variant === 'secondary' ? colors.surface : 'transparent';
  const fg = variant === 'secondary' ? colors.ink : variant === 'link' ? colors.blue : '#FFFFFF';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        variant === 'link' ? styles.linkButton : styles.button,
        { backgroundColor: bg },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        isDisabled && variant !== 'link' && variant !== 'secondary' && { opacity: 0.35 },
        isDisabled && (variant === 'link' || variant === 'secondary') && { opacity: 0.45 },
        pressed && { opacity: 0.8 },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[variant === 'link' ? styles.linkText : styles.buttonText, { color: fg }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorBox}>
      <Text style={styles.errorText}>{message}</Text>
      {onRetry ? <Button title="Coba lagi" variant="link" onPress={onRetry} /> : null}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.ink} size="large" />
    </View>
  );
}

export const styles = StyleSheet.create({
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pillSmall: { paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 12, fontWeight: '600' },
  pillTextSmall: { fontSize: 11 },
  avatar: { borderWidth: 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '700', color: colors.ink },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 16 },
  label: { fontSize: 11, color: colors.muted },
  button: { height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { fontSize: 15, fontWeight: '600' },
  linkButton: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 14, fontWeight: '600' },
  errorBox: { padding: 16, gap: 4, alignItems: 'center' },
  errorText: { color: colors.red, fontSize: 14, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
