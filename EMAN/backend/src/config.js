// Membaca file .env (tanpa library tambahan)
const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-ganti-di-production',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  dbFile: process.env.DB_FILE === ':memory:' ? ':memory:' : path.resolve(__dirname, '..', process.env.DB_FILE || './data/eman.db'),
  uploadDir: process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.resolve(__dirname, '..', 'data', 'uploads'),
  maxQtyPerOrder: 2,
  // Pembayaran. Tanpa XENDIT_SECRET_KEY aplikasi memakai mode simulasi (tombol "Simulasikan pembayaran").
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${Number(process.env.PORT) || 3000}`).replace(/\/+$/, ''),
  xendit: {
    secretKey: process.env.XENDIT_SECRET_KEY || '',
    callbackToken: process.env.XENDIT_CALLBACK_TOKEN || '',
    apiBase: (process.env.XENDIT_API_BASE || 'https://api.xendit.co').replace(/\/+$/, ''),
    restrictMethods: process.env.XENDIT_RESTRICT_METHODS !== '0', // batasi channel sesuai pilihan di Eman
  },
  paymentWindowMin: Number(process.env.PAYMENT_WINDOW_MIN) || 30,
};
