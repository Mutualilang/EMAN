// Menjalankan semua test case, lalu membuat laporan di folder reports/
const path = require('node:path');
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const cfg = require('./config');
const { makeHelpers } = require('./lib/helpers');
const { runAll } = require('./lib/runner');

(async () => {
  // Cek dulu server Eman hidup supaya pesan errornya jelas
  try { await fetch(cfg.BASE_URL + '/api/payments/config'); }
  catch { console.error(`\nServer Eman tidak terjangkau di ${cfg.BASE_URL}.\nJalankan dulu "npm run dev" di folder backend, lalu ulangi.\n`); process.exit(2); }

  // Siapkan data uji: pastikan ada minimal satu listing yang masih bisa dibeli (listing lama hilang 1 jam setelah jam pickup berakhir)
  try {
    const { boxes } = await (await fetch(cfg.BASE_URL + '/api/boxes')).json();
    if (!boxes.some((b) => b.status === 'available')) {
      const call = async (p, body, token) => (await fetch(cfg.BASE_URL + '/api' + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }));
      const login = await (await call('/auth/login', cfg.MERCHANT)).json();
      const t = (h) => new Date(Date.now() + h * 3600e3).toISOString();
      const r = await call('/boxes', { agree_rules: true, kind: 'surprise', title: 'QA Surprise Bag', possible_items: 'roti tawar, donat', price: 15000, original_value: 45000, stock: 5,
        pickup_start: t(1), pickup_end: t(6), expires_at: t(30), halal_status: 'halal', allergens: ['gluten'] }, login.token);
      console.log(r.ok ? 'Data uji: listing "QA Surprise Bag" dibuat otomatis (tidak ada listing tersedia).' : `PERINGATAN: gagal membuat listing uji (${r.status}). Cek akun merchant di config.js.`);
    }
  } catch (e) { console.log('PERINGATAN: persiapan data uji gagal:', e.message); }

  const options = new chrome.Options().addArguments('--window-size=1280,900', '--lang=id-ID');
  if (cfg.HEADLESS) options.addArguments('--headless=new');
  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  const out = path.join(__dirname, 'reports');
  const ctx = { driver, baseUrl: cfg.BASE_URL };
  ctx.h = makeHelpers(driver, path.join(out, 'screenshots'));
  require('./tests/eman.test.js'); // mendaftarkan test case
  let code = 0;
  try {
    const { summary } = await runAll(ctx, out);
    console.log(`\n=== Ringkasan: ${summary.pass} lulus, ${summary.fail} gagal, ${summary.skip} dilewati dari ${summary.total} test case ===`);
    console.log(`Laporan: ${path.join(out, 'report.html')}`);
    if (summary.fail) code = 1;
  } finally { await driver.quit(); }
  process.exit(code);
})().catch((e) => { console.error('\nGagal menjalankan Selenium:', e.message); process.exit(2); });
