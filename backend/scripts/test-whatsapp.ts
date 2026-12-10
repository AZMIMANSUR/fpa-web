/**
 * Kirim pesan uji lewat pengaturan WhatsApp di backend/.env (tanpa login).
 * Pemakaian (dari folder backend):  npm run test-whatsapp -- 081234567890
 *                                   npm run test-whatsapp -- --email azmi@zerone.co.id
 */
import { config } from '../src/config.js';
import { maskPhone, normalizePhone, otpMessage, sendWhatsApp } from '../src/otp/whatsapp.js';

const args = process.argv.slice(2);
let phone = args[0];

console.log('OTP_MODE          :', config.otp.mode, config.otp.mode !== 'whatsapp' ? '  <- harus "whatsapp" agar login mengirim OTP' : '');
console.log('WHATSAPP_PROVIDER :', config.whatsapp.provider, config.whatsapp.provider === 'console' ? '  <- console = TIDAK dikirim, hanya log' : '');
if (config.whatsapp.provider === 'http') {
  console.log('WHATSAPP_HTTP_URL :', config.whatsapp.httpUrl);
  console.log('Header token      :', config.whatsapp.httpAuthHeader, config.whatsapp.httpAuthValue ? '(terisi)' : '(KOSONG)');
  console.log('Template body     :', config.whatsapp.httpBody);
}

if (args[0] === '--email') {
  const { findActiveUsersByEmail } = await import('../src/auth/users.repo.js');
  const { pool } = await import('../src/db.js');
  const users = await findActiveUsersByEmail(args[1] ?? '');
  await pool.end();
  if (users.length !== 1) {
    console.error(`\nEmail ${args[1]} cocok dengan ${users.length} user aktif (harus tepat 1).`);
    process.exit(1);
  }
  phone = users[0].phone ?? '';
  console.log(`\nusers.phone milik ${args[1]}:`, JSON.stringify(phone));
  if (!phone.replace(/\D/g, '')) {
    console.error('users.phone kosong. Isi dulu nomornya di tabel users.');
    process.exit(1);
  }
}

if (!phone) {
  console.error('\nPemakaian: npm run test-whatsapp -- 081234567890   atau   -- --email nama@domain');
  process.exit(1);
}

console.log(`\nMengirim pesan uji ke ${normalizePhone(phone)} (${maskPhone(phone)}) ...`);
try {
  await sendWhatsApp(phone, `[UJI] ${otpMessage('123456', config.otp.ttlMinutes)}`, '123456');
  console.log('\nBERHASIL dari sisi backend. Cek WhatsApp di HP tujuan.');
  console.log('Jika pesan tidak masuk padahal BERHASIL, server WhatsApp menerima request tapi tidak meneruskannya:');
  console.log('cek format nomor (WHATSAPP_HTTP_BODY: {{phone}} / {{chatId}} / {{jid}}) dan log server WhatsApp Anda.');
} catch (e) {
  console.error('\nGAGAL:', (e as Error).message);
  process.exit(1);
}
