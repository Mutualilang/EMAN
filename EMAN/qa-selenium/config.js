// Pengaturan tes. Bisa diubah lewat variabel lingkungan tanpa mengedit file ini.
module.exports = {
  BASE_URL: (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  // Akun yang sudah ada di database (dibuat oleh `npm run seed` di folder backend)
  ADMIN: { email: process.env.ADMIN_EMAIL || 'admin@eman.test', password: process.env.ADMIN_PASSWORD || 'password123' },
  MERCHANT: { email: process.env.MERCHANT_EMAIL || 'merchant@eman.test', password: process.env.MERCHANT_PASSWORD || 'password123' },
  TIMEOUT: Number(process.env.TIMEOUT_MS) || 10000, // batas tunggu elemen (ms)
  HEADLESS: process.argv.includes('--headless') || process.env.HEADLESS === '1',
  SLOW_MS: Number(process.env.SLOW_MS) || 0, // jeda antar-aksi supaya mudah ditonton (mis. SLOW_MS=400)
};
