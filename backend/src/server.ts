import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

const server = createApp().listen(config.port, () => {
  console.info(`API FPA berjalan di http://localhost:${config.port}`);
  const w = config.whatsapp;
  const target = w.provider === 'http' ? ` -> ${w.httpUrl}` : '';
  console.info(
    `OTP_MODE=${config.otp.mode}` +
      (config.otp.mode === 'whatsapp' ? `, WHATSAPP_PROVIDER=${w.provider}${target}` : '') +
      (config.otp.mode === 'whatsapp' && w.provider === 'console' ? ' (pesan HANYA ditulis ke log, tidak dikirim)' : ''),
  );
});

let stopping = false;
function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  console.info(`${signal} diterima, menutup server...`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  server.closeIdleConnections();
  // jangan menggantung lebih dari 10 detik (docker stop default menunggu 10 detik)
  setTimeout(() => process.exit(0), 8000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
