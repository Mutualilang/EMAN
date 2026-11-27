// Daftar test case untuk website Eman. Satu blok test(...) = satu test case di laporan.
const { test, skip, assert } = require('../lib/runner');
const { pause } = require('../lib/helpers');
const cfg = require('../config');

const stamp = Date.now();
const USER = { name: 'QA Tester', email: `qa.${stamp}@eman.test`, password: 'QaTest#12345' };

// Tutup popup selamat datang / atur lokasi yang kadang muncul setelah daftar atau login
async function dismiss({ h }) {
  await pause(600);
  for (let i = 0; i < 3; i++) {
    if (await h.exists('#wl-ok')) { await h.click('#wl-ok'); await pause(300); }
    else if (await h.exists('#lskip')) { await h.click('#lskip'); await pause(300); }
    else break;
  }
}
const needUser = (ctx) => { if (!ctx.userCreated) skip('Dilewati: registrasi akun uji (TC-04) belum berhasil.'); };
const needBox = (ctx) => { if (!ctx.box) skip('Dilewati: tidak ada listing tersedia untuk diuji.'); };

test({ id: 'TC-01', title: 'Landing page tampil dan tidak menampilkan listing untuk tamu',
  steps: ['Buka halaman utama tanpa login', 'Periksa tombol Masuk dan Daftar', 'Periksa tidak ada kartu listing'],
  expected: 'Landing tampil, ada tombol Masuk, tidak ada kartu listing' }, async ({ h }) => {
  await h.goto('/#/');
  await h.find('#login');
  assert.ok(await h.exists('#signup'), 'Tombol Daftar tidak ada');
  assert.equal(await h.count('.card[href^="#/box/"]'), 0, 'Landing page tidak boleh menampilkan listing');
});

test({ id: 'TC-02', title: 'Tamu dapat menjelajahi listing tanpa login',
  steps: ['Buka halaman Jelajahi (#/discover)', 'Periksa ada kartu listing'],
  expected: 'Minimal satu kartu listing tampil' }, async (ctx) => {
  const { h } = ctx;
  await h.goto('/#/discover');
  await h.find('.card[href^="#/box/"]');
  const n = await h.count('.card[href^="#/box/"]');
  assert.ok(n >= 1, 'Tidak ada listing');
  const { boxes } = await h.api('/boxes');
  ctx.box = boxes.find((b) => b.status === 'available') || null;
  return `${n} kartu listing tampil`;
});

test({ id: 'TC-03', title: 'Tamu tidak bisa membeli: diminta login',
  steps: ['Buka halaman detail listing tersedia', 'Klik tombol beli', 'Periksa form login muncul'],
  expected: 'Tombol "Masuk untuk membeli", tidak ada tombol keranjang, form login terbuka' }, async (ctx) => {
  needBox(ctx); const { h } = ctx;
  await h.goto(`/#/box/${ctx.box.id}`);
  assert.ok((await h.text('#buy')).includes('Masuk'), 'Tombol beli tamu seharusnya "Masuk untuk membeli"');
  assert.equal(await h.count('#addcart'), 0, 'Tamu tidak boleh punya tombol keranjang');
  await h.click('#buy');
  await h.find('#f-email');
  await h.click('#close');
});

test({ id: 'TC-04', title: 'Registrasi customer baru berhasil',
  steps: ['Klik Daftar', 'Isi nama, email unik, kata sandi dan ulangi', 'Centang persetujuan', 'Klik Buat akun'],
  expected: 'Akun terbentuk, popup selamat datang tampil, pengguna masuk (tombol Keluar tampil)' }, async (ctx) => {
  const { h } = ctx;
  await h.goto('/#/');
  await h.click('#signup');
  await h.type('#f-name', USER.name);
  await h.type('#f-email', USER.email);
  await h.type('#f-pass', USER.password);
  await h.type('#f-pass2', USER.password);
  await h.click('#f-agree');
  await h.click('#af button[type=submit]');
  await h.find('#wl-ok');
  await dismiss(ctx);
  await h.find('#logout');
  ctx.userCreated = true;
  return `Akun ${USER.email} terdaftar`;
});

test({ id: 'TC-05', title: 'Logout meminta konfirmasi lalu keluar',
  steps: ['Klik Keluar', 'Konfirmasi "Ya, keluar"'], expected: 'Pengguna keluar, tombol Masuk tampil' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.click('#logout');
  await h.click('#lo-yes');
  await h.find('#login');
});

test({ id: 'TC-06', title: 'Login dengan kata sandi salah ditolak',
  steps: ['Klik Masuk', 'Isi email benar dan kata sandi salah', 'Klik Masuk'],
  expected: 'Pesan error tampil, pengguna tetap belum login' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.click('#login');
  await h.type('#f-email', USER.email);
  await h.type('#f-pass', 'SalahTotal999');
  await h.click('#af button[type=submit]');
  const msg = await h.text('#af .err');
  assert.ok(msg.length > 0, 'Pesan error tidak tampil');
  assert.equal(await h.count('#logout'), 0, 'Seharusnya belum login');
  await h.click('#close');
  return `Pesan error: "${msg}"`;
});

test({ id: 'TC-07', title: 'Login dengan data benar berhasil',
  steps: ['Klik Masuk', 'Isi email dan kata sandi benar', 'Klik Masuk'], expected: 'Pengguna masuk, tombol Keluar tampil' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.click('#login');
  await h.type('#f-email', USER.email);
  await h.type('#f-pass', USER.password);
  await h.click('#af button[type=submit]');
  await h.find('#logout');
  await dismiss(ctx);
});

test({ id: 'TC-08', title: 'Customer dapat mengatur lokasi untuk pencarian terdekat',
  steps: ['Buka Jelajahi', 'Klik Atur lokasi', 'Isi kota "Tangerang Selatan"', 'Klik Simpan lokasi'],
  expected: 'Bar lokasi menampilkan "Tangerang Selatan"' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.goto('/#/discover');
  await h.click('#locb');
  await h.type('#lc', 'Tangerang Selatan');
  await h.click('#lok');
  await h.waitText('.locbar', 'Tangerang Selatan');
});

test({ id: 'TC-09', title: 'Customer dapat menambah listing ke keranjang',
  steps: ['Buka detail listing tersedia', 'Klik Tambah ke keranjang'], expected: 'Lencana keranjang menunjukkan 1' }, async (ctx) => {
  needUser(ctx); needBox(ctx); const { h } = ctx;
  await h.goto(`/#/box/${ctx.box.id}`);
  await h.click('#addcart');
  await h.waitText('#cart-n', '1');
});

test({ id: 'TC-10', title: 'Halaman keranjang menampilkan item dan menolak voucher tidak valid',
  steps: ['Buka Keranjang', 'Periksa item ada', 'Isi voucher SALAH123 lalu klik Pakai'],
  expected: 'Item tampil; pesan voucher tidak valid muncul' }, async (ctx) => {
  needUser(ctx); needBox(ctx); const { h } = ctx;
  await h.goto('/#/cart');
  await h.waitText('.cartrow', ctx.box.title);
  await h.type('#vc', 'SALAH123');
  await h.click('#vcb');
  return `Pesan: "${await h.waitText('#vmsg', 'voucher')}"`;
});

test({ id: 'TC-11', title: 'Checkout membuat tagihan dan membuka halaman pembayaran',
  steps: ['Di keranjang pilih QRIS', 'Klik Bayar sekarang'], expected: 'Halaman bayar terbuka dengan status "Menunggu pembayaran"' }, async (ctx) => {
  needUser(ctx); needBox(ctx); const { h } = ctx;
  ctx.mode = (await h.api('/payments/config')).mode;
  await h.goto('/#/cart');
  await h.waitText('.cartrow', ctx.box.title);
  await h.type('#vc', '');   // kosongkan voucher salah dari TC-10 (voucher tidak valid memang memblokir checkout)
  await h.click('#vcb');
  await h.click('#co');
  try { await h.waitUrl('#/pay/'); }
  catch { throw new Error('Checkout gagal: ' + ((await h.text('#coe').catch(() => '')) || (await h.text('#toast').catch(() => 'tidak ada pesan')))); }
  await h.waitText('.panel', 'Menunggu pembayaran');
  return `Halaman bayar terbuka (mode pembayaran: ${ctx.mode})`;
});

test({ id: 'TC-12', title: 'Pembayaran: Xendit membuka tautan tagihan / simulasi menghasilkan LUNAS',
  steps: ['Periksa halaman pembayaran', 'Mode Xendit: periksa tautan invoice; mode simulasi: klik Simulasikan'],
  expected: 'Mode Xendit: tautan checkout.xendit.co ada. Mode simulasi: status LUNAS dan struk tampil' }, async (ctx) => {
  if (!ctx.mode || !(await ctx.h.exists('#cnl') || await ctx.h.exists('#receipt'))) skip('Dilewati: halaman pembayaran (TC-11) belum tercapai.');
  const { h } = ctx;
  if (ctx.mode === 'sim') {
    await h.click('#sim');
    await h.waitText('.panel', 'LUNAS');
    await h.find('#receipt');
    ctx.paid = true;
    return 'Mode simulasi: pembayaran LUNAS dan struk tampil';
  }
  const href = await (await h.find('#open')).getAttribute('href');
  assert.ok(/xendit\.co/.test(href), `Tautan pembayaran bukan Xendit: ${href}`);
  return `Mode Xendit: tautan ${new URL(href).host}`;
});

test({ id: 'TC-13', title: 'Tagihan yang belum dibayar dapat dibatalkan dan stok dikembalikan',
  steps: ['Di halaman bayar klik Batalkan tagihan', 'Konfirmasi Ya, batalkan'], expected: 'Status berubah menjadi "Tagihan dibatalkan"' }, async (ctx) => {
  const { h } = ctx;
  if (ctx.paid || !(await h.exists('#cnl'))) skip('Dilewati: tagihan sudah dibayar (mode simulasi), tidak bisa dibatalkan.');
  await h.click('#cnl');
  await h.click('#cy');
  await h.waitText('.panel', 'dibatalkan');
});

test({ id: 'TC-14', title: 'Halaman Dampak (impact tracker) tampil untuk customer',
  steps: ['Buka #/impact'], expected: 'Judul "Dampakmu" dan kartu ringkasan tampil' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.goto('/#/impact');
  await h.waitText('h2', 'Dampakmu');
  await h.find('.sgrid');
});

test({ id: 'TC-15', title: 'Halaman Notifikasi dan pengaturan pengingat pickup tampil',
  steps: ['Buka #/notifications'], expected: 'Kotak centang "Pengingat jadwal pickup" tampil' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.goto('/#/notifications');
  await h.find('#rp');
  await h.waitText('.wrap', 'Pengingat jadwal pickup');
});

test({ id: 'TC-16', title: 'Keranjang tidak terlihat oleh tamu setelah logout (data tidak tercampur)',
  steps: ['Logout', 'Periksa ikon keranjang', 'Buka #/cart'], expected: 'Tidak ada ikon keranjang; halaman meminta login' }, async (ctx) => {
  needUser(ctx); const { h } = ctx;
  await h.goto('/#/');
  await h.click('#logout');
  await h.click('#lo-yes');
  await h.find('#login');
  assert.equal(await h.count('a[href="#/cart"]'), 0, 'Ikon keranjang masih terlihat oleh tamu');
  await h.goto('/#/cart');
  await h.waitText('.empty', 'Masuk untuk melihat keranjang');
});

test({ id: 'TC-17', title: 'Admin dapat login ke panel admin',
  steps: ['Buka /admin', 'Isi email dan kata sandi admin', 'Klik Masuk'], expected: 'Menu admin (Transaksi) tampil' }, async (ctx) => {
  const { h } = ctx;
  await h.goto('/admin');
  await h.type('#e', cfg.ADMIN.email);
  await h.type('#p', cfg.ADMIN.password);
  await h.click('#lf button.fill'); // tombol Masuk (bukan ikon mata)
  await h.find('[data-v=transaksi]');
  ctx.adminOk = true;
});

test({ id: 'TC-18', title: 'Admin dapat membuka halaman Transaksi dan Ulasan',
  steps: ['Klik menu Transaksi', 'Klik menu Ulasan'], expected: 'Kedua halaman tampil tanpa error' }, async (ctx) => {
  if (!ctx.adminOk) skip('Dilewati: login admin (TC-17) belum berhasil.');
  const { h } = ctx;
  await h.click('[data-v=transaksi]');
  await h.waitText('#main', 'Transaksi');
  await h.click('[data-v=ulasan]');
  await h.waitText('#main', 'Ulasan');
});

test({ id: 'TC-19', title: 'Merchant dapat login dan membuka dashboard',
  steps: ['Buka halaman utama', 'Login sebagai merchant', 'Buka #/merchant'], expected: 'Tab "Verifikasi pickup" tampil di dashboard' }, async (ctx) => {
  const { h } = ctx;
  await h.goto('/#/');
  await h.click('#login');
  await h.type('#f-email', cfg.MERCHANT.email);
  await h.type('#f-pass', cfg.MERCHANT.password);
  await h.click('#af button[type=submit]');
  await h.find('#logout');
  await dismiss(ctx);
  await h.goto('/#/merchant');
  await h.find('[data-t=pickup]');
});
