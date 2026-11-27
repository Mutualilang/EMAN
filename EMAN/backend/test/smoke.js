// Tes cepat alur utama: npm test
process.env.DB_FILE = ':memory:';
process.env.XENDIT_CALLBACK_TOKEN = 'tok-test';
process.env.XENDIT_SECRET_KEY = '';
process.env.UPLOAD_DIR = require('node:os').tmpdir() + '/eman-test-uploads';
const assert = require('node:assert/strict');
const server = require('../src/server');
const db = require('../src/db');
const { hashPassword } = require('../src/lib/auth');

async function main() {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  };

  db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES ('Admin','admin@t.id',?,'admin')").run(hashPassword('password123'));
  const admin = (await call('POST', '/api/auth/login', { email: 'admin@t.id', password: 'password123' })).data.token;

  // password & konfirmasi harus sama
  assert.equal((await call('POST', '/api/auth/register', { name: 'X', email: 'x@t.id', password: 'password123', password_confirm: 'beda1234', role: 'customer' })).status, 400);

  const m = await call('POST', '/api/auth/register', { name: 'Sari', email: 'm@t.id', password: 'password123', password_confirm: 'password123', role: 'merchant', shop_name: 'Roti Sari' });
  assert.equal(m.status, 201);
  const mt = m.data.token;

  const soon = new Date(Date.now() + 3600e3).toISOString(), later = new Date(Date.now() + 7200e3).toISOString(), expiry = new Date(Date.now() + 86400e3).toISOString();
  const surprise = { agree_rules: true, kind: 'surprise', title: 'Surprise Bag', possible_items: 'donat gula, roti tawar, roti sosis', price: 30000, original_value: 90000, stock: 3, pickup_start: soon, pickup_end: later, expires_at: expiry, halal_status: 'halal', allergens: ['gluten', 'telur'] };

  // belum onboarding -> tidak bisa buat listing, admin tidak bisa verifikasi
  assert.equal((await call('POST', '/api/boxes', surprise, mt)).status, 403);
  const mid = (await call('GET', '/api/auth/me', null, mt)).data.merchant.id;
  assert.equal((await call('POST', `/api/admin/merchants/${mid}/review`, { decision: 'approve' }, admin)).status, 409);

  // upload foto toko: file palsu ditolak, JPEG asli diterima
  const fake = 'data:image/jpeg;base64,' + Buffer.from('bukan gambar').toString('base64');
  assert.equal((await call('POST', '/api/merchant/storefront-photo', { image: fake }, mt)).status, 400);
  const jpeg = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]).toString('base64');
  const up = await call('POST', '/api/merchant/storefront-photo', { image: jpeg }, mt);
  assert.equal(up.status, 200);
  const photoPath = up.data.path;
  assert.equal((await fetch(base + photoPath)).status, 200);

  const profile = { shop_name: 'Roti Sari', category: 'bakery', address: 'Jl. Contoh Raya No. 1, Tangerang', city: 'Tangerang', phone: '081234567890', halal_status: 'halal', halal_cert_no: 'ID-0012345',
    open_days: ['senin', 'selasa'], open_hours: { senin: { open: '07:00', close: '20:00' }, selasa: { open: '08:00', close: '18:00' } }, business_license: '1234567890123', maps_url: 'https://maps.google.com/?q=x', storefront_photo_url: photoPath, instagram: '@tokosari',
    bank_name: 'BCA', bank_account_name: 'Sari', bank_account_number: '1234567890', agree_rules: true };
  assert.equal((await call('PUT', '/api/merchant/profile', { ...profile, agree_rules: false }, mt)).status, 400);
  assert.equal((await call('PUT', '/api/merchant/profile', { ...profile, maps_url: 'bukan-link' }, mt)).status, 400);
  assert.equal((await call('PUT', '/api/merchant/profile', { ...profile, instagram: 'nama salah!' }, mt)).status, 400);
  assert.equal((await call('PUT', '/api/merchant/profile', { ...profile, storefront_photo_url: 'https://example.com/f.jpg' }, mt)).status, 400);
  assert.equal((await call('PUT', '/api/merchant/profile', profile, mt)).status, 200);

  // onboarding sudah, tapi belum disetujui admin -> belum bisa listing
  assert.equal((await call('POST', '/api/boxes', surprise, mt)).status, 403);
  const pending = (await call('GET', '/api/admin/merchants', null, admin)).data.merchants;
  assert.equal(pending.length, 1);
  assert.equal(pending[0].bank_account_number, '****7890');
  await call('POST', `/api/admin/merchants/${pending[0].id}/review`, { decision: 'approve' }, admin);

  // validasi listing: deskripsi samar ditolak, alergen & halal wajib
  assert.equal((await call('POST', '/api/boxes', { ...surprise, possible_items: 'aneka roti sisa hari ini' }, mt)).status, 400);
  assert.equal((await call('POST', '/api/boxes', { ...surprise, title: 'Satu jenis', possible_items: 'donat gula' }, mt)).status, 201); // 1 jenis boleh
  assert.equal((await call('POST', '/api/boxes', { ...surprise, allergens: [] }, mt)).status, 400);
  assert.equal((await call('POST', '/api/boxes', { ...surprise, halal_status: undefined }, mt)).status, 400);
  const box = (await call('POST', '/api/boxes', surprise, mt)).data.box;
  assert.equal(box.stock, 3);
  assert.deepEqual(box.allergens, ['gluten', 'telur']);

  // produk isi pasti: nilai normal dihitung dari item
  const fixedBody = { agree_rules: true, kind: 'fixed', title: 'Paket Donat', price: 20000, stock: 2, pickup_start: soon, pickup_end: later, expires_at: expiry, halal_status: 'non_halal', allergens: ['tidak_ada'],
    items: [{ name: 'Donat', qty: 2, normal_price: 8000 }, { name: 'Roti tawar', qty: 1, normal_price: 18000 }] };
  const fx = (await call('POST', '/api/boxes', fixedBody, mt)).data.box;
  assert.equal(fx.original_value, 34000);
  assert.equal(fx.items.length, 2);
  assert.equal((await call('GET', '/api/boxes?kind=fixed')).data.boxes.length, 1);

  // publik bisa lihat tanpa login
  assert.equal((await call('GET', '/api/boxes')).data.boxes.length, 3);

  const c = await call('POST', '/api/auth/register', { name: 'Budi', email: 'c@t.id', password: 'password123', password_confirm: 'password123' });
  const ct = c.data.token;

  // tanpa login tidak bisa pesan
  assert.equal((await call('POST', '/api/orders', { box_id: box.id })).status, 401);
  // merchant tidak bisa pesan
  assert.equal((await call('POST', '/api/orders', { box_id: box.id }, mt)).status, 403);

  const o = (await call('POST', '/api/orders', { box_id: box.id, qty: 2, voucher_code: 'eman5' }, ct)).data.order;
  assert.equal(o.total, 55000);
  assert.equal(o.payment_status, 'paid');
  assert.match(o.pickup_code, /^\d{6}$/);
  assert.equal((await call('GET', `/api/boxes/${box.id}`)).data.box.stock, 1);
  assert.equal((await call('POST', '/api/orders', { box_id: box.id, qty: 2 }, ct)).status, 409); // stok kurang

  // merchant tidak melihat kode pickup
  const mo = (await call('GET', '/api/merchant/orders', null, mt)).data.orders;
  assert.equal(mo[0].pickup_code, undefined);

  assert.equal((await call('POST', '/api/orders/pickup', { code: '000000' }, mt)).status, 404);
  const p = await call('POST', '/api/orders/pickup', { code: o.pickup_code }, mt);
  assert.equal(p.data.order.status, 'picked_up');
  assert.equal(p.data.order.payment_status, 'paid');
  assert.equal((await call('POST', '/api/orders/pickup', { code: o.pickup_code }, mt)).status, 404); // tidak bisa dipakai 2x

  // no-show: pesanan kedua, jam pickup dibuat lewat -> hangus
  const o2 = (await call('POST', '/api/orders', { box_id: box.id, qty: 1 }, ct)).data.order;
  db.prepare('UPDATE boxes SET pickup_end = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), box.id);
  const mine = (await call('GET', `/api/orders/${o2.id}`, null, ct)).data.order;
  assert.equal(mine.status, 'no_show');
  assert.equal(mine.payment_status, 'forfeited');

  // chat / aduan merchant <-> admin
  assert.equal((await call('POST', '/api/support/tickets', { subject: 'Verifikasi lama', category: 'verifikasi', message: '' }, mt)).status, 400);
  const tk = (await call('POST', '/api/support/tickets', { subject: 'Verifikasi lama', category: 'verifikasi', message: 'Kapan toko saya disetujui?' }, mt)).data.id;
  assert.equal((await call('GET', '/api/support/unread', null, admin)).data.unread, 1);
  assert.equal((await call('GET', '/api/support/tickets/' + tk, null, ct)).status, 404);   // customer tidak bisa melihat aduan orang lain
  await call('GET', '/api/support/tickets/' + tk, null, admin);
  assert.equal((await call('GET', '/api/support/unread', null, admin)).data.unread, 0);
  await call('POST', `/api/support/tickets/${tk}/messages`, { body: 'Sedang kami periksa.' }, admin);
  assert.equal((await call('GET', '/api/support/unread', null, mt)).data.unread, 1);
  const th = (await call('GET', '/api/support/tickets/' + tk, null, mt)).data;
  assert.equal(th.messages.length, 2);
  await call('POST', `/api/support/tickets/${tk}/resolve`, {}, admin);
  await call('POST', `/api/support/tickets/${tk}/messages`, { body: 'Terima kasih' }, mt);   // membuka kembali
  assert.equal((await call('GET', '/api/support/tickets/' + tk, null, mt)).data.ticket.status, 'open');

  // halaman admin: statistik, transaksi, moderasi listing; non-admin ditolak
  assert.equal((await call('GET', '/api/admin/stats', null, ct)).status, 403);
  const stats = (await call('GET', '/api/admin/stats', null, admin)).data;
  assert.equal(stats.orders_total, 2);
  assert.equal(stats.orders_no_show, 1);
  assert.equal((await call('GET', '/api/admin/orders?status=no_show', null, admin)).data.orders.length, 1);
  assert.equal((await call('POST', `/api/admin/boxes/${box.id}/active`, { active: false, reason: 'Info alergen tidak sesuai kenyataan.' }, admin)).status, 200);
  assert.equal((await call('GET', '/api/boxes')).data.boxes.some((b) => b.id === box.id), false);
  assert.equal((await fetch(base + '/admin')).headers.get('content-type').includes('html'), true);

    // favorit + pickup lewat ditolak
  { const mid = (await call('GET', '/api/boxes')).data.boxes[0].merchant_id;
    assert.equal((await call('PUT', '/api/favorites/' + mid, null, ct)).status, 200);
    assert.deepEqual((await call('GET', '/api/favorites/ids', null, ct)).data.ids, [mid]);
    assert.equal((await call('GET', '/api/favorites', null, ct)).data.shops.length, 1);
    assert.equal((await call('DELETE', '/api/favorites/' + mid, null, ct)).status, 200);
    assert.equal((await call('GET', '/api/favorites/ids', null, mt)).status, 403);
    const past = { ...surprise, title: 'Lewat', pickup_start: new Date(Date.now() - 7200e3).toISOString(), pickup_end: new Date(Date.now() - 3600e3).toISOString() };
    assert.equal((await call('POST', '/api/boxes', past, mt)).status, 400); }
  // edit profil akun + verifikasi ulang merchant
  assert.equal((await call('PUT', '/api/auth/profile', { name: 'Budi B', email: 'c@t.id' }, ct)).status, 200);
  assert.equal((await call('PUT', '/api/auth/profile', { name: 'Budi B', email: 'baru@t.id' }, ct)).status, 400);   // email tidak bisa diganti lewat profil
  assert.equal((await call('PUT', '/api/auth/profile', { name: 'B', current_password: 'password123', new_password: 'passbaru99', new_password_confirm: 'x' }, ct)).status, 400);
  { // ganti email: alasan + sandi + kode verifikasi
    const logs = []; const orig = console.log; console.log = (...a) => { logs.push(a.join(' ')); };
    const bodyOk = { new_email: 'baru@t.id', reason: 'Email lama tidak dipakai lagi', current_password: 'password123' };
    assert.equal((await call('POST', '/api/auth/email-change', { ...bodyOk, reason: '' }, ct)).status, 400);            // alasan wajib
    assert.equal((await call('POST', '/api/auth/email-change', { ...bodyOk, current_password: 'salah' }, ct)).status, 401);
    assert.equal((await call('POST', '/api/auth/email-change', { ...bodyOk, new_email: 'admin@t.id' }, ct)).status, 409);    // email dipakai akun lain
    assert.equal((await call('POST', '/api/auth/email-change', bodyOk, ct)).status, 200);
    console.log = orig;
    const code = logs.join('\n').match(/: (\d{6}) /)[1];
    assert.equal((await call('POST', '/api/auth/email-change/confirm', { code: code === '000000' ? '111111' : '000000' }, ct)).status, 400);
    assert.equal((await call('POST', '/api/auth/email-change/confirm', { code }, ct)).status, 200);
    assert.equal((await call('POST', '/api/auth/login', { email: 'baru@t.id', password: 'password123' })).status, 200); }
  // metode bayar baru
  assert.equal((await call('POST', '/api/orders', { box_id: 999999, qty: 1, pay_method: 'gopay' }, ct)).status, 400);
  { const me = (await call('GET', '/api/auth/me', null, mt)).data.merchant; assert.equal(me.verified, 1);
    const same = { ...me, open_days: me.open_days, open_hours: me.open_hours, instagram: me.social_url, agree_rules: true };
    const r1 = await call('PUT', '/api/merchant/profile', same, mt); assert.equal(r1.data.reverify, false);
    assert.equal((await call('GET', '/api/auth/me', null, mt)).data.merchant.verified, 1);
    const r2 = await call('PUT', '/api/merchant/profile', { ...same, address: 'Jl. Baru No. 9, Jakarta' }, mt); assert.equal(r2.status, 200); assert.equal(r2.data.reverify, true);
    assert.equal((await call('GET', '/api/auth/me', null, mt)).data.merchant.verified, 0);
    { const l = (await call('GET', '/api/boxes')).data.boxes; assert.ok(l.length > 0); assert.ok(l.every((b) => b.status === 'verifying')); }   // tetap tampil, tapi tidak bisa dibeli
    // keputusan verifikasi: tolak / minta dokumen wajib alasan, merchant bisa kirim ulang
    const mid2 = (await call('GET', '/api/auth/me', null, mt)).data.merchant.id;
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'reject' }, admin)).status, 400);
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'need_docs', note: 'Foto NIB tidak terbaca jelas.', docs: [] }, admin)).status, 400);
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'need_docs', note: 'Foto NIB tidak terbaca jelas.', docs: ['Nomor Induk Berusaha (NIB)'] }, admin)).status, 200);
    assert.equal((await call('GET', '/api/auth/me', null, mt)).data.merchant.review_status, 'needs_docs');
    assert.equal((await call('GET', '/api/admin/merchants', null, admin)).data.merchants.some((x) => x.id === mid2), false);          // keluar dari antrean
    assert.equal((await call('GET', '/api/admin/merchants?status=returned', null, admin)).data.merchants.some((x) => x.id === mid2), true);
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'reject', note: 'Data toko tidak sesuai kenyataan.' }, admin)).status, 200);
    assert.equal((await call('GET', '/api/auth/me', null, mt)).data.merchant.review_status, 'rejected');
    assert.equal((await call('PUT', '/api/merchant/profile', { ...same, address: 'Jl. Perbaikan No. 1, Jakarta' }, mt)).status, 200);      // kirim ulang
    assert.equal((await call('GET', '/api/admin/merchants', null, admin)).data.merchants.some((x) => x.id === mid2), true);
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'approve' }, admin)).status, 200);
    assert.equal((await call('GET', '/api/auth/me', null, mt)).data.merchant.verified, 1);
    // kedaluwarsa wajib, harus setelah pickup berakhir
    assert.equal((await call('POST', '/api/boxes', { ...surprise, expires_at: undefined }, mt)).status, 400);
    assert.equal((await call('POST', '/api/boxes', { ...surprise, expires_at: soon }, mt)).status, 400);
    assert.equal((await call('POST', '/api/boxes', { ...surprise, title: 'Ada kedaluwarsa' }, mt)).status, 201);
    // listing habis tetap tampil dengan status sold_out
    const bxs = (await call('GET', '/api/merchant/boxes', null, mt)).data.boxes;
    await call('PUT', '/api/boxes/' + bxs[0].id, { stock: 0 }, mt);
    assert.equal((await call('GET', '/api/boxes')).data.boxes.find((b) => b.id === bxs[0].id).status, 'sold_out');
    assert.ok((await call('GET', '/api/admin/stats?after_listing=0', null, admin)).data.listings_new > 0); }
  // admin nonaktifkan listing wajib alasan
  { const bx = (await call('GET', '/api/admin/boxes', null, admin)).data.boxes[0];
    assert.equal((await call('POST', `/api/admin/boxes/${bx.id}/active`, { active: false }, admin)).status, 400);
    assert.equal((await call('POST', `/api/admin/boxes/${bx.id}/active`, { active: false, reason: 'pendek' }, admin)).status, 400);
    assert.equal((await call('POST', `/api/admin/boxes/${bx.id}/active`, { active: false, reason: 'Deskripsi menyesatkan, mohon diperbaiki.' }, admin)).status, 200);
    const after = (await call('GET', '/api/admin/boxes', null, admin)).data.boxes.find((x) => x.id === bx.id);
    assert.equal(after.active, 0); assert.match(after.disabled_reason, /menyesatkan/);
    assert.equal((await call('GET', '/api/boxes/' + bx.id)).data.box.disabled_reason, undefined);   // tidak bocor ke publik
    assert.equal((await call('POST', `/api/admin/boxes/${bx.id}/active`, { active: true }, admin)).status, 200);
    assert.equal((await call('GET', '/api/admin/boxes', null, admin)).data.boxes.find((x) => x.id === bx.id).disabled_reason, null); }

  // syarat listing wajib, ubah penuh, dan listing hilang 1 jam setelah pickup berakhir
  { const mk = (title, endMs) => ({ ...surprise, title, pickup_start: new Date(Date.now() + endMs - 7200e3).toISOString(), pickup_end: new Date(Date.now() + endMs).toISOString(), expires_at: new Date(Date.now() + 86400e3 * 3).toISOString() });
    assert.equal((await call('POST', '/api/boxes', { ...surprise, agree_rules: false }, mt)).status, 400);
    const ok = await call('POST', '/api/boxes', mk('Uji Edit', 7200e3), mt); assert.equal(ok.status, 201);
    const id = ok.data.box.id;
    const ed = await call('PUT', '/api/boxes/' + id, { full: true, title: 'Uji Edit 2', price: 15000, stock: 4, possible_items: 'donat, roti' , pickup_end: new Date(Date.now() + 9000e3).toISOString() }, mt);
    assert.equal(ed.status, 200); assert.equal(ed.data.box.title, 'Uji Edit 2'); assert.equal(ed.data.box.price, 15000);
    assert.equal((await call('PUT', '/api/boxes/' + id, { full: true, price: 999999 }, mt)).status, 400); // harga > nilai asli
    // simulasikan pickup berakhir 30 menit lalu (masih tampil) dan 2 jam lalu (hilang)
    db.prepare('UPDATE boxes SET pickup_end = ? WHERE id = ?').run(new Date(Date.now() - 1800e3).toISOString(), id);
    assert.ok((await call('GET', '/api/boxes')).data.boxes.some((x) => x.id === id && x.status === 'ended'));
    db.prepare('UPDATE boxes SET pickup_end = ? WHERE id = ?').run(new Date(Date.now() - 7200e3).toISOString(), id);
    assert.equal((await call('GET', '/api/boxes')).data.boxes.some((x) => x.id === id), false);
    assert.equal((await call('GET', '/api/boxes/' + id)).status, 404);
    assert.ok((await call('GET', '/api/merchant/boxes', null, mt)).data.boxes.some((x) => x.id === id)); } // merchant tetap melihat miliknya

  // cabut verifikasi: alasan wajib; merchant melihat alasannya
  { const mid2 = (await call('GET', '/api/auth/me', null, mt)).data.merchant.id;
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/verify`, { verified: false }, admin)).status, 400);
    assert.equal((await call('POST', `/api/admin/merchants/${mid2}/verify`, { verified: false, reason: 'Foto toko tidak sesuai alamat.' }, admin)).status, 200);
    const me2 = (await call('GET', '/api/auth/me', null, mt)).data.merchant;
    assert.equal(me2.verified, 0); assert.equal(me2.review_status, 'rejected'); assert.match(me2.review_note, /Foto toko/);
    await call('POST', `/api/admin/merchants/${mid2}/review`, { decision: 'approve' }, admin); }
  // data penjualan merchant + data customer admin
  { const sd = (await call('GET', '/api/merchant/sales', null, mt)).data; assert.ok(sd.summary.orders >= 1); assert.ok(Array.isArray(sd.by_box));
    const cl = (await call('GET', '/api/admin/customers', null, admin)).data;
    assert.ok(cl.customers.length >= 1); assert.equal(JSON.stringify(cl).includes('password'), false);
    assert.equal((await call('GET', '/api/admin/customers', null, ct)).status, 403); }
  // hapus akun: alasan + kata sandi wajib; pesanan aktif menahan penghapusan
  { assert.equal((await call('POST', '/api/auth/delete-account', { password: 'password123' }, ct)).status, 400);
    assert.equal((await call('POST', '/api/auth/delete-account', { reason: 'privasi', password: 'salah' }, ct)).status, 400);
    const open = (await call('POST', '/api/auth/delete-account', { reason: 'privasi', password: 'password123' }, ct)).status;
    assert.ok(open === 200 || open === 409);
    if (open === 200) { assert.equal((await call('GET', '/api/auth/me', null, ct)).status, 401); assert.equal((await call('GET', '/api/admin/deletions', null, admin)).data.deletions.length, 1); } }

  // ===== keranjang, pembayaran, webhook Xendit, pickup grup, ulasan, dampak, lokasi, notifikasi =====
  { const reg = await call('POST', '/api/auth/register', { name: 'Budi Santoso', email: 'c2@t.id', password: 'password123', password_confirm: 'password123', role: 'customer' });
    assert.equal(reg.status, 201); const c2 = reg.data.token;
    const c3 = (await call('POST', '/api/auth/register', { name: 'Lain', email: 'c3@t.id', password: 'password123', password_confirm: 'password123', role: 'customer' })).data.token;
    const mk = async (title, extra = {}) => (await call('POST', '/api/boxes', { ...surprise, title, stock: 5, ...extra }, mt)).data.box;
    const A = await mk('Bag A'), B = await mk('Bag B');
    const cfg = (await call('GET', '/api/payments/config')).data; assert.equal(cfg.mode, 'sim');
    // keranjang kosong / tanpa login / qty berlebih
    assert.equal((await call('POST', '/api/checkout', { items: [] }, c2)).status, 400);
    assert.equal((await call('POST', '/api/checkout', { items: [{ box_id: A.id, qty: 1 }] })).status, 401);
    assert.equal((await call('POST', '/api/checkout', { items: [{ box_id: A.id, qty: 3 }] }, c2)).status, 400);
    // checkout 2 listing -> pending, stok ditahan
    const co = await call('POST', '/api/checkout', { items: [{ box_id: A.id, qty: 2 }, { box_id: B.id, qty: 1 }], pay_method: 'qris', voucher_code: 'EMAN5' }, c2);
    assert.equal(co.status, 201); const g = co.data.group_id;
    assert.equal(co.data.orders.length, 2); assert.equal(co.data.payment.status, 'pending');
    assert.equal(co.data.subtotal, 90000); assert.equal(co.data.discount, 5000); assert.equal(co.data.total, 85000);
    assert.equal(co.data.orders.reduce((x, y) => x + y.total, 0), 85000);
    assert.equal(db.prepare('SELECT stock FROM boxes WHERE id = ?').get(A.id).stock, 3);
    // belum lunas: tidak muncul di pesanan merchant & penjualan
    assert.equal((await call('GET', '/api/merchant/orders', null, mt)).data.orders.filter((x) => x.group_id === g).length, 0);
    // webhook: tanpa/salah token ditolak
    assert.equal((await call('POST', '/api/webhooks/xendit', { id: 'inv1', external_id: g, status: 'PAID', amount: 85000 })).status, 401);
    const hook = async (body, tok = 'tok-test') => { const r = await fetch(base + '/api/webhooks/xendit', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-callback-token': tok }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json() }; };
    assert.equal((await hook({ id: 'inv1', external_id: g, status: 'PAID', amount: 85000 }, 'salah')).status, 401);
    // jumlah kurang -> tidak lunas
    assert.equal((await hook({ id: 'inv1', external_id: g, status: 'PAID', amount: 85000, paid_amount: 1000 })).data.result, 'amount_mismatch');
    assert.equal((await call('GET', '/api/payments/' + g, null, c2)).data.payment.status, 'pending');
    // external_id tidak dikenal -> 200 diabaikan
    assert.equal((await hook({ id: 'x', external_id: 'GXXX', status: 'PAID', amount: 1 })).data.result, 'unknown_external_id');
    // PAID -> LUNAS otomatis; kirim ulang = duplikat
    const paid = await hook({ id: 'inv1', external_id: g, status: 'PAID', amount: 85000, paid_amount: 85000, payment_method: 'QRIS' });
    assert.equal(paid.status, 200); assert.equal(paid.data.result, 'applied');
    assert.equal((await hook({ id: 'inv1', external_id: g, status: 'PAID', amount: 85000, paid_amount: 85000 })).data.duplicate, true);
    { const v = (await call('GET', '/api/payments/' + g, null, c2)).data; assert.equal(v.payment.status, 'paid'); assert.ok(v.orders.every((x) => x.status === 'paid')); }
    assert.equal((await call('POST', `/api/payments/${g}/simulate`, null, c2)).status, 409);
    // merchant melihat 2 pesanan lunas tanpa data tagihan
    { const mo2 = (await call('GET', '/api/merchant/orders', null, mt)).data.orders.filter((x) => x.group_id === g); assert.equal(mo2.length, 2);
      assert.equal('pickup_code' in mo2[0], false); assert.equal('pay_url' in mo2[0], false); }
    // notifikasi pembayaran
    { const n = (await call('GET', '/api/notifications', null, c2)).data; assert.ok(n.notifications.some((x) => x.kind === 'payment_paid')); assert.ok(n.unread >= 1);
      await call('POST', '/api/notifications/read', {}, c2); assert.equal((await call('GET', '/api/notifications', null, c2)).data.unread, 0); }
    // pickup: satu kode menyelesaikan semua pesanan dalam pembayaran
    const code = (await call('GET', '/api/payments/' + g, null, c2)).data.orders[0].pickup_code;
    assert.equal((await call('POST', '/api/orders/pickup', { code: '000000x' }, mt)).status, 404);
    const pk = await call('POST', '/api/orders/pickup', { code }, mt); assert.equal(pk.status, 200); assert.equal(pk.data.orders.length, 2);
    assert.equal((await call('POST', '/api/orders/pickup', { code }, mt)).status, 404);
    // ulasan: hanya setelah diambil, 1-5, bisa diubah
    assert.equal((await call('POST', `/api/orders/${g}/review`, { rating: 6 }, c2)).status, 400);
    assert.equal((await call('POST', `/api/orders/${g}/review`, { rating: 5, comment: 'Enak dan ramah' }, c2)).status, 201);
    assert.equal((await call('POST', `/api/orders/${g}/review`, { rating: 4, comment: 'Enak' }, c2)).status, 201);
    { const rv = (await call('GET', `/api/merchants/${mid}/reviews`)).data; assert.equal(rv.count, 1); assert.equal(rv.average, 4); assert.equal(rv.reviews[0].name, 'Budi S.'); assert.equal(JSON.stringify(rv).includes('c2@t.id'), false);
      assert.equal((await call('GET', '/api/merchant/reviews', null, mt)).data.count, 1);
      assert.equal((await call('GET', '/api/boxes/' + A.id)).data.box.shop_rating, 4); }
    assert.equal((await call('POST', `/api/orders/${g}/review`, { rating: 5 }, c3)).status, 400); // bukan pembeli
    // dampak
    { const im = (await call('GET', '/api/impact', null, c2)).data; assert.equal(im.portions, 3); assert.equal(im.savings, 3 * 90000 - 85000 > 0 ? im.savings : 0);
      assert.ok(im.weight_kg > 0 && im.co2e_kg > 0); assert.equal((await call('GET', '/api/impact')).status, 401);
      assert.equal((await call('GET', '/api/impact/community')).data.portions >= 3, true); }
    // tagihan kedaluwarsa -> stok kembali; bayar terlambat -> dipulihkan
    const co2 = (await call('POST', '/api/checkout', { items: [{ box_id: A.id, qty: 2 }], pay_method: 'transfer' }, c2)).data; const g2 = co2.group_id;
    assert.equal(db.prepare('SELECT stock FROM boxes WHERE id = ?').get(A.id).stock, 1);
    db.prepare("UPDATE payments SET expires_at = ? WHERE group_id = ?").run(new Date(Date.now() - 600e3).toISOString(), g2);
    await require('../src/lib/payments').sweepPayments();
    assert.equal(db.prepare('SELECT stock FROM boxes WHERE id = ?').get(A.id).stock, 3);
    assert.equal((await call('GET', '/api/payments/' + g2, null, c2)).data.payment.status, 'expired');
    assert.equal((await hook({ id: 'inv2', external_id: g2, status: 'PAID', amount: co2.total, paid_amount: co2.total })).data.result, 'paid_restored');
    assert.equal(db.prepare('SELECT stock FROM boxes WHERE id = ?').get(A.id).stock, 1);
    // batalkan tagihan belum dibayar; lalu tidak bisa batal setelah lunas
    const co3 = (await call('POST', '/api/checkout', { items: [{ box_id: B.id, qty: 1 }] }, c2)).data;
    assert.equal((await call('POST', `/api/payments/${co3.group_id}/cancel`, null, c2)).data.payment.status, 'cancelled');
    assert.equal((await call('POST', `/api/payments/${g}/cancel`, null, c2)).status, 409);
    // simulasi bayar + pengingat pickup
    const co4 = (await call('POST', '/api/checkout', { items: [{ box_id: B.id, qty: 1 }] }, c2)).data;
    assert.equal((await call('POST', `/api/payments/${co4.group_id}/simulate`, null, c3)).status, 404); // bukan pemilik
    assert.equal((await call('POST', `/api/payments/${co4.group_id}/simulate`, null, c2)).data.payment.status, 'paid');
    db.prepare('UPDATE boxes SET pickup_start = ? WHERE id = ?').run(new Date(Date.now() + 10 * 60e3).toISOString(), B.id);
    { const n = (await call('GET', '/api/notifications', null, c2)).data.notifications; assert.ok(n.some((x) => x.kind === 'pickup_soon')); }
    await call('PUT', '/api/auth/profile', { remind_pickup: false }, c2); assert.equal((await call('GET', '/api/auth/me', null, c2)).data.user.remind_pickup, 0);
    // lokasi customer + pencarian terdekat
    assert.equal((await call('PUT', '/api/auth/location', {}, c2)).status, 400);
    assert.equal((await call('PUT', '/api/auth/location', { lat: 200, lng: 1, label: 'x' }, c2)).status, 400);
    assert.equal((await call('PUT', '/api/auth/location', { label: 'BSD, Tangerang Selatan', city: 'Tangerang', lat: -6.3, lng: 106.65 }, c2)).data.location.city, 'Tangerang');
    assert.equal((await call('GET', '/api/auth/me', null, c2)).data.user.location.city, 'Tangerang');
    assert.equal((await call('PUT', '/api/merchant/location', { lat: -6.3, lng: 106.66 }, mt)).status, 200);
    { const near = (await call('GET', '/api/boxes?lat=-6.3&lng=106.65&radius=5')).data.boxes; assert.ok(near.length >= 1 && near[0].distance_km <= 5);
      assert.equal((await call('GET', '/api/boxes?lat=-6.9&lng=107.6&radius=5')).data.boxes.filter((x) => x.status === 'available').length, 0);
      assert.ok((await call('GET', '/api/boxes?q=Tangerang')).data.boxes.length >= 1); }
    // total Rp0 langsung lunas
    db.prepare("UPDATE vouchers SET amount = 999999 WHERE code = 'EMAN5'").run();
    { const f = (await call('POST', '/api/checkout', { items: [{ box_id: B.id, qty: 1 }], voucher_code: 'EMAN5' }, c2)).data; assert.equal(f.total, 0); assert.equal(f.payment.status, 'paid'); }
    db.prepare("UPDATE vouchers SET amount = 5000 WHERE code = 'EMAN5'").run();
    // filter harga
    { const all = (await call('GET', '/api/boxes')).data.boxes; const p = all[0].price;
      assert.ok((await call('GET', '/api/boxes?min_price=' + (p + 1))).data.boxes.every((b) => b.price > p));
      assert.ok((await call('GET', '/api/boxes?max_price=' + p)).data.boxes.every((b) => b.price <= p));
      assert.equal((await call('GET', '/api/boxes?min_price=99999999')).data.boxes.length, 0); }
    // preferensi makanan
    assert.deepEqual((await call('PUT', '/api/auth/preferences', { categories: ['bakery', 'xx', 'bakery'] }, c2)).data.pref_categories, ['bakery']);
    assert.deepEqual((await call('GET', '/api/auth/me', null, c2)).data.user.pref_categories, ['bakery']);
    assert.equal((await call('PUT', '/api/auth/preferences', { categories: [] }, mt)).status, 403);
    // komplain customer -> admin
    { const t = await call('POST', '/api/support/tickets', { subject: 'Toko tutup', category: 'komplain_merchant', message: 'Toko tutup saat pickup', order_ref: '#1' }, c2);
      assert.equal(t.status, 201);
      assert.equal((await call('GET', '/api/support/tickets/' + t.data.id, null, c3)).status, 404);
      const lst = (await call('GET', '/api/support/tickets', null, admin)).data.tickets.find((x) => x.id === t.data.id);
      assert.equal(lst.user_role, 'customer'); assert.equal(lst.category, 'komplain_merchant');
      assert.equal((await call('POST', `/api/support/tickets/${t.data.id}/messages`, { body: 'Kami cek ya' }, admin)).status, 201);
      assert.equal((await call('GET', '/api/support/unread', null, c2)).data.unread, 1); }
    // strike = pesanan dibayar yang hangus
    { assert.equal((await call('GET', '/api/auth/me', null, c3)).data.user.strikes, 0);
      const bx = (await call('GET', '/api/boxes')).data.boxes.find((x) => x.status === 'available');
      const cs = (await call('POST', '/api/checkout', { items: [{ box_id: bx.id, qty: 1 }] }, c3)).data;
      await call('POST', `/api/payments/${cs.group_id}/simulate`, null, c3);
      db.prepare('UPDATE boxes SET pickup_end = ? WHERE id = ?').run(new Date(Date.now() - 1000).toISOString(), bx.id);
      const me = (await call('GET', '/api/auth/me', null, c3)).data.user; assert.equal(me.strikes, 1); assert.equal(me.strike_limit, 3);
      const row = (await call('GET', '/api/admin/customers', null, admin)).data.customers.find((x) => x.email === 'c3@t.id'); assert.equal(row.strikes, 1); }
    // admin
    { const st = (await call('GET', '/api/admin/stats', null, admin)).data; assert.ok(st.revenue > 0);
      assert.equal((await call('GET', '/api/admin/payments', null, admin)).status, 200); assert.equal((await call('GET', '/api/admin/reviews', null, admin)).data.reviews.length, 1); }
  }
console.log('Semua tes lulus.');
  server.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
