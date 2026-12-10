import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors, Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';

/**
 * Konfirmasi Setujui / Tolak:
 * - iOS: form sheet (lembar dari bawah)
 * - Android: layar penuh yang naik dari bawah (form sheet sering tampil kosong / tidak muncul di Android)
 */
const decisionSheet: ComponentProps<typeof Stack.Screen>['options'] =
  Platform.OS === 'ios'
    ? { presentation: 'formSheet', sheetAllowedDetents: [0.92], sheetGrabberVisible: true }
    : { presentation: 'modal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: colors.surface } };

function RootStack() {
  const { phase } = useAuth();
  if (phase === 'loading') return <Loading />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={phase === 'ready'} redirectTo="/login">
        <Stack.Screen name="index" />
        <Stack.Screen name="fpa/[id]/index" />
        <Stack.Screen name="fpa/[id]/items" />
        <Stack.Screen
          name="fpa/[id]/approve"
          options={decisionSheet}
        />
        <Stack.Screen
          name="fpa/[id]/reject"
          options={decisionSheet}
        />
      </Stack.Protected>
      <Stack.Protected guard={phase === 'signedOut'} redirectTo={phase === 'mfa' ? '/otp' : '/'}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={phase === 'mfa'} redirectTo={phase === 'ready' ? '/' : '/login'}>
        <Stack.Screen name="otp" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootStack />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
