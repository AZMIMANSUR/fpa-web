/** Format angka gaya Indonesia tanpa bergantung pada Intl (aman di semua engine JS). */
export function formatNumber(n: number): string {
  const rounded = Math.round(Math.abs(n));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function rupiah(n: number): string {
  return `${n < 0 ? '−' : ''}Rp ${formatNumber(n)}`;
}

/** Selisih dengan tanda + / − */
export function signedRupiah(n: number): string {
  if (n === 0) return 'Rp 0';
  return `${n > 0 ? '+' : '−'}Rp ${formatNumber(n)}`;
}

export function qty(n: number, uom?: string | null): string {
  const v = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
  return `${v} ${uom || 'pcs'}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** "23 Nov 2026, 10.02" */
export function dateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${hh}.${mm}`;
}

export function date(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function countdown(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** 0812-3456-4410 / 62812... / +62812... -> +62812... (format E.164 untuk Supabase) */
export function toE164(input: string): string {
  const d = input.replace(/\D/g, '');
  if (d.startsWith('0')) return `+62${d.slice(1)}`;
  if (d.startsWith('62')) return `+${d}`;
  return `+${d}`;
}
