import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiError } from './api';

interface State<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  /** waktu data terakhir berhasil diambil */
  updatedAt: Date | null;
}

interface Options {
  /**
   * Ambil ulang data secara berkala (milidetik) selama layar terbuka dan aplikasi aktif.
   * Kosongkan / 0 untuk mematikan.
   */
  pollMs?: number;
}

/**
 * Ambil data dari API. Dimuat ulang otomatis:
 * - saat `deps` berubah,
 * - setiap kali layar kembali difokuskan (mis. setelah menutup dialog setujui/tolak),
 * - saat aplikasi dibuka lagi dari latar belakang,
 * - berkala setiap `pollMs` selama layar terbuka (jika diisi).
 * Pemuatan ulang otomatis berjalan diam-diam: data lama tetap tampil sampai data baru datang.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[], options: Options = {}) {
  const { pollMs = 0 } = options;
  const [state, setState] = useState<State<T>>({ data: null, error: null, loading: true, updatedAt: null });
  const reqId = useRef(0);
  const inFlight = useRef(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fetcher, deps);

  const load = useCallback(
    async (silent = false) => {
      // Pemuatan diam-diam dilewati jika masih ada yang berjalan (hindari tumpukan request)
      if (silent && inFlight.current) return;
      const id = ++reqId.current;
      inFlight.current = true;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await run();
        if (id === reqId.current) setState({ data, error: null, loading: false, updatedAt: new Date() });
      } catch (e) {
        if (id === reqId.current) {
          const message = e instanceof ApiError ? e.message : 'Terjadi kesalahan';
          setState((s) => ({ ...s, error: message, loading: false }));
        }
      } finally {
        if (id === reqId.current) inFlight.current = false;
      }
    },
    [run],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      // Saat layar kembali difokuskan (bukan saat pertama dibuka)
      if (first.current) first.current = false;
      else void load(true);

      // Aplikasi dibuka lagi dari latar belakang
      const appSub = AppState.addEventListener('change', (next) => {
        if (next === 'active') void load(true);
      });

      // Berkala, hanya selama layar ini terbuka dan aplikasi aktif
      const timer =
        pollMs > 0
          ? setInterval(() => {
              if (AppState.currentState === 'active') void load(true);
            }, pollMs)
          : null;

      return () => {
        appSub.remove();
        if (timer) clearInterval(timer);
      };
    }, [load, pollMs]),
  );

  return { ...state, reload: load };
}
