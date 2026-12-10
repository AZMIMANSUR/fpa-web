/**
 * Pengirim pesan WhatsApp untuk OTP_MODE=whatsapp.
 * Pilih lewat WHATSAPP_PROVIDER: console (log saja), http (server WhatsApp sendiri), fonnte, twilio.
 * Untuk provider lain, tambahkan fungsi baru dan daftarkan di sendWhatsApp().
 */
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

/** 0812-3456-4410 / +62 812... / 62812... -> 6281234564410 */
export function normalizePhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.startsWith('0')) return `62${d.slice(1)}`;
  return d;
}

/** 6281234564410 -> 0812 •••• 4410 */
export function maskPhone(phone: string): string {
  const d = normalizePhone(phone);
  const local = d.startsWith('62') ? `0${d.slice(2)}` : d;
  if (local.length < 8) return '••••';
  return `${local.slice(0, 4)} •••• ${local.slice(-4)}`;
}

export function otpMessage(code: string, ttlMinutes: number): string {
  return `Kode OTP persetujuan FPA Balrich: ${code}\n\nBerlaku ${ttlMinutes} menit. Jangan berikan kode ini kepada siapa pun.`;
}

function sendFailed(detail: string): HttpError {
  console.error(`[whatsapp] gagal kirim: ${detail}`);
  return new HttpError(502, 'whatsapp_failed', 'Gagal mengirim kode OTP lewat WhatsApp. Coba lagi beberapa saat.');
}

async function sendConsole(to: string, text: string) {
  console.info(`[whatsapp:console] ke ${to}:\n${text}`);
}

/** Isi placeholder {{nama}} di template JSON; nilai di-escape agar JSON tetap valid. */
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (whole, key: string) =>
    key in vars ? JSON.stringify(vars[key]).slice(1, -1) : whole,
  );
}

/** Server WhatsApp sendiri (wa-listener, whatsapp-web.js, Baileys, dsb.) lewat HTTP POST JSON. */
async function sendHttp(to: string, text: string, code: string) {
  const w = config.whatsapp;
  const body = fillTemplate(w.httpBody, {
    phone: to,
    jid: `${to}@s.whatsapp.net`,
    chatId: `${to}@c.us`,
    message: text,
    code,
  });
  let res: Response;
  try {
    res = await fetch(w.httpUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(w.httpAuthValue ? { [w.httpAuthHeader]: w.httpAuthValue } : {}),
      },
      body,
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    throw sendFailed(`tidak bisa menghubungi ${w.httpUrl}: ${(e as Error).message}`);
  }
  const raw = await res.text().catch(() => '');
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(raw);
  } catch {
    /* respons bukan JSON: cukup cek status HTTP */
  }
  // Gagal jika HTTP bukan 2xx, atau server menjawab status/success = false
  const flagged = [json.status, json.Status, json.success, json.ok].some((v) => v === false);
  if (!res.ok || flagged) {
    throw sendFailed(`${w.httpUrl} HTTP ${res.status}: ${raw.slice(0, 300) || 'tanpa isi'}`);
  }
  console.info(`[whatsapp] terkirim ke ${maskPhone(to)} lewat ${w.httpUrl} (HTTP ${res.status}): ${raw.slice(0, 200) || 'tanpa isi'}`);
}

/** https://docs.fonnte.com/api-send-message/ */
async function sendFonnte(to: string, text: string) {
  const body = new URLSearchParams({ target: to, message: text, countryCode: '62' });
  let res: Response;
  try {
    res = await fetch(config.whatsapp.fonnteUrl, {
      method: 'POST',
      headers: { Authorization: config.whatsapp.fonnteToken },
      body,
    });
  } catch (e) {
    throw sendFailed(`tidak bisa menghubungi Fonnte: ${(e as Error).message}`);
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  // Fonnte kadang memakai "Status" (S besar) pada respons gagal
  const ok = json.status === true || json.Status === true;
  if (!res.ok || !ok) throw sendFailed(`Fonnte HTTP ${res.status}: ${String(json.reason ?? json.detail ?? 'tanpa keterangan')}`);
  console.info(`[whatsapp] terkirim ke ${maskPhone(to)} lewat Fonnte: ${String(json.detail ?? '')}`);
}

/** Twilio Messages API dengan pengirim whatsapp:+... */
async function sendTwilio(to: string, text: string) {
  const w = config.whatsapp;
  const body = new URLSearchParams({
    From: `whatsapp:${w.twilioFrom.startsWith('+') ? w.twilioFrom : `+${w.twilioFrom}`}`,
    To: `whatsapp:+${to}`,
    Body: text,
  });
  let res: Response;
  try {
    res = await fetch(`${w.twilioUrl}/2010-04-01/Accounts/${w.twilioAccountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${w.twilioAccountSid}:${w.twilioAuthToken}`).toString('base64')}`,
      },
      body,
    });
  } catch (e) {
    throw sendFailed(`tidak bisa menghubungi Twilio: ${(e as Error).message}`);
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    throw sendFailed(`Twilio HTTP ${res.status}: ${String(json.message ?? 'tanpa keterangan')}`);
  }
  console.info(`[whatsapp] terkirim ke ${maskPhone(to)} lewat Twilio (HTTP ${res.status})`);
}

/** Kirim teks ke nomor WhatsApp (format bebas, dinormalisasi ke 62xxxx). */
export async function sendWhatsApp(phone: string, text: string, code = ''): Promise<void> {
  const to = normalizePhone(phone);
  switch (config.whatsapp.provider) {
    case 'http':
      return sendHttp(to, text, code);
    case 'fonnte':
      return sendFonnte(to, text);
    case 'twilio':
      return sendTwilio(to, text);
    default:
      return sendConsole(to, text);
  }
}
