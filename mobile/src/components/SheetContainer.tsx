import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './ui';

/**
 * Pembungkus layar konfirmasi Setujui / Tolak.
 * iOS: tampil sebagai form sheet (lembar dari bawah).
 * Android: tampil sebagai layar penuh dari bawah, jadi perlu jarak aman status bar.
 * Keyboard tidak menutupi kolom catatan/alasan.
 */
export function SheetContainer({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView
      edges={Platform.OS === 'android' ? ['top', 'bottom'] : ['bottom']}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
