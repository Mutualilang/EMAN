const crypto = require('node:crypto');
const db = require('../db');
const config = require('../config');
const { requireAuth } = require('../lib/auth');
const { bad, conflict, notFound, int, HttpError } = require('../lib/http');
const { sweepNoShows, ORDER_SELECT } = require('../lib/orders');
const pay = require('../lib/payments');
const { scanPickupReminders } = require('../lib/notify');

const PAY_METHODS = ['qris', 'transfer', 'card'];
const MAX_ITEMS = 8;

function voucherDiscount(code, subtotal) {
  if (!code) return { code: null, discount: 0 };
  const v = db.prepare('SELECT * FROM vouchers WHERE code = ? AND active = 1').get(String(code).trim().toUpperCase());
  if (!v) throw bad('Kode voucher tidak valid.');
  return { code: v.code, discount: Math.min(v.amount, subtotal) };
}

function newPickupCode() {
  for (;;) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    if (!db.prepare("SELECT 1 FROM orders WHERE pickup_code = ? AND status IN ('pending','paid')").get(code)) return code;
  }
}

// Sembunyikan kode pickup & data tagihan dari merchant
const forMerchant = ({ pickup_code, qr_token, pay_url, pay_expires_at, pay_provider, pay_status, ...rest }) => rest;
// Pesanan yang sudah berbayar (dilihat merchant/penjualan)
const PAID_STATES = "('paid','picked_up','no_show')";

// Buat pesanan (satu baris per listing, satu group) + tagihan. Stok ditahan selama tagihan berlaku.
async function checkout(user, body) {
  const raw = Array.isArray(body.items) ? body.items : [];
  if (!raw.length) throw bad('Keranjang kosong.');
  if (raw.length > MAX_ITEMS) throw bad(`Maksimal ${MAX_ITEMS} item per pembayaran.`);
  const merged = new Map();
  for (const it of raw) {
    const id = int(it.box_id, 'Listing', { min: 1 });
    const qty = int(it.qty ?? 1, 'Jumlah', { min: 1, max: config.maxQtyPerOrder });
    merged.set(id, (merged.get(id) || 0) + qty);
  }
  const payMethod = String(body.pay_method || 'qris').toLowerCase();
  if (!PAY_METHODS.includes(payMethod)) throw bad('Metode pembayaran tidak didukung.');

  const groupId = pay.newGroupId();
  const nowMs = Date.now();
  const { total, expiresAt, shop } = db.transaction(() => {
    const nowIso = new Date(nowMs).toISOString();
    const boxes = [];
    for (const [id, qty] of merged) {
      if (qty > config.maxQtyPerOrder) throw bad(`Maksimal ${config.maxQtyPerOrder} per listing.`);
      const box = db.prepare('SELECT b.*, m.verified, m.shop_name FROM boxes b JOIN merchants m ON m.id = b.merchant_id WHERE b.id = ?').get(id);
      if (!box || !box.active || !box.verified) throw notFound('Ada listing yang sudah tidak tersedia.');
      if (box.pickup_end <= nowIso) throw conflict(`Jam pickup "${box.title}" sudah lewat.`);
      if (box.stock < qty) throw conflict(`Stok "${box.title}" tidak cukup.`);
      boxes.push({ box, qty });
    }
    if (new Set(boxes.map((x) => x.box.merchant_id)).size > 1) throw bad('Satu pembayaran hanya untuk satu toko. Pisahkan keranjang per toko.');

    const subtotal = boxes.reduce((s, x) => s + x.box.price * x.qty, 0);
    const { code, discount } = voucherDiscount(body.voucher_code, subtotal);
    const earliestEnd = Math.min(...boxes.map((x) => Date.parse(x.box.pickup_end)));
    const expMs = Math.min(nowMs + config.paymentWindowMin * 60_000, earliestEnd);
    if (expMs - nowMs < 5 * 60_000) throw conflict('Jam pickup hampir habis, tidak cukup waktu untuk membayar.');

    const pickupCode = newPickupCode();
    let left = discount;
    boxes.forEach((x, i) => {
      const sub = x.box.price * x.qty;
      const d = i === boxes.length - 1 ? left : Math.min(left, Math.floor((discount * sub) / subtotal));
      left -= d;
      db.prepare('UPDATE boxes SET stock = stock - ? WHERE id = ?').run(x.qty, x.box.id);
      db.prepare(`INSERT INTO orders (user_id, box_id, qty, subtotal, discount, total, voucher_code, pay_method, status, payment_status, pickup_code, qr_token, group_id)
        VALUES (?,?,?,?,?,?,?,?, 'pending','pending', ?,?,?)`)
        .run(user.id, x.box.id, x.qty, sub, d, sub - d, code, payMethod, pickupCode, crypto.randomBytes(16).toString('hex'), groupId);
    });
    const total = subtotal - discount;
    const provider = total === 0 ? 'free' : pay.mode();
    db.prepare(`INSERT INTO payments (group_id, user_id, merchant_id, provider, external_id, amount, pay_method, status, expires_at, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?, 'pending', ?, ?, ?)`)
      .run(groupId, user.id, boxes[0].box.merchant_id, provider, groupId, total, payMethod, new Date(expMs).toISOString(), nowIso, nowIso);
    return { total, expiresAt: new Date(expMs).toISOString(), shop: boxes[0].box.shop_name };
  });

  const p = db.prepare('SELECT * FROM payments WHERE group_id = ?').get(groupId);
  if (p.provider === 'free') pay.markGroupPaid(groupId, { method: 'FREE', amount: 0 });
  else if (p.provider === 'xendit') {
    try {
      const inv = await pay.createInvoice({
        externalId: groupId, amount: total, description: `Pesanan Eman - ${shop}`, email: user.email, name: user.name,
        expiresAt, payMethod, successUrl: `${config.publicBaseUrl}/#/pay/${groupId}`, failureUrl: `${config.publicBaseUrl}/#/pay/${groupId}`,
      });
      db.prepare('UPDATE payments SET invoice_id = ?, invoice_url = ?, updated_at = ? WHERE group_id = ?')
        .run(inv.id, inv.invoice_url, new Date().toISOString(), groupId);
    } catch (e) {
      console.error('[checkout] gagal membuat invoice Xendit:', e.message);
      pay.expireGroup(groupId, 'cancelled'); // kembalikan stok
      throw new HttpError(502, 'Gagal membuat tagihan pembayaran. Coba lagi sebentar lagi.');
    }
  }
  return groupId;
}

function groupView(groupId, userId) {
  const orders = db.prepare(`${ORDER_SELECT} WHERE o.group_id = ? AND o.user_id = ? ORDER BY o.id`).all(groupId, userId);
  if (!orders.length) return null;
  const payment = db.prepare('SELECT group_id, provider, amount, pay_method, status, paid_method, paid_at, expires_at, invoice_url, note FROM payments WHERE group_id = ?').get(groupId);
  return { group_id: groupId, orders, payment: payment ? { ...payment, mode: payment.provider } : null,
    total: orders.reduce((s, o) => s + o.total, 0), subtotal: orders.reduce((s, o) => s + o.subtotal, 0), discount: orders.reduce((s, o) => s + o.discount, 0) };
}

module.exports = (r) => {
  r.post('/api/vouchers/check', (ctx) => voucherDiscount(ctx.body.code, int(ctx.body.subtotal ?? 0, 'Subtotal')));

  r.get('/api/payments/config', () => ({ mode: pay.mode(), window_min: config.paymentWindowMin }));

  // CUSTOMER: checkout keranjang (satu toko). Pesanan 'pending' sampai pembayaran LUNAS (webhook Xendit).
  r.post('/api/checkout', requireAuth('customer'), async (ctx) => {
    const gid = await checkout(ctx.user, ctx.body);
    ctx.status = 201;
    return groupView(gid, ctx.user.id);
  });

  // Kompatibilitas: satu listing. Pada mode simulasi langsung dianggap lunas.
  r.post('/api/orders', requireAuth('customer'), async (ctx) => {
    const gid = await checkout(ctx.user, { items: [{ box_id: ctx.body.box_id, qty: ctx.body.qty ?? 1 }], pay_method: ctx.body.pay_method, voucher_code: ctx.body.voucher_code });
    if (pay.mode() === 'sim') pay.markGroupPaid(gid, { method: 'SIMULASI' });
    ctx.status = 201;
    const v = groupView(gid, ctx.user.id);
    return { order: v.orders[0], group: v };
  });

  r.get('/api/payments/:group', requireAuth('customer'), async (ctx) => {
    sweepNoShows();
    let v = groupView(ctx.params.group, ctx.user.id);
    if (!v) throw notFound('Pembayaran tidak ditemukan.');
    return v;
  });

  // "Cek status pembayaran": tanya langsung ke Xendit (berguna bila webhook belum sampai, mis. di localhost tanpa tunnel)
  r.post('/api/payments/:group/check', requireAuth('customer'), async (ctx) => {
    const p = db.prepare('SELECT * FROM payments WHERE group_id = ? AND user_id = ?').get(ctx.params.group, ctx.user.id);
    if (!p) throw notFound('Pembayaran tidak ditemukan.');
    if (p.status === 'pending' && p.provider === 'xendit') {
      try { await pay.syncPayment(p); } catch (e) { console.error('[check]', e.message); throw new HttpError(502, 'Belum bisa menghubungi layanan pembayaran. Coba lagi.'); }
    }
    return groupView(ctx.params.group, ctx.user.id);
  });

  // Hanya mode simulasi (tanpa kunci Xendit): menandai LUNAS seperti webhook.
  r.post('/api/payments/:group/simulate', requireAuth('customer'), (ctx) => {
    if (pay.mode() !== 'sim') throw new HttpError(403, 'Simulasi hanya tersedia saat Xendit belum dikonfigurasi.');
    const p = db.prepare('SELECT * FROM payments WHERE group_id = ? AND user_id = ?').get(ctx.params.group, ctx.user.id);
    if (!p) throw notFound('Pembayaran tidak ditemukan.');
    if (p.status !== 'pending') throw conflict('Pembayaran ini sudah tidak menunggu.');
    if (p.expires_at <= new Date().toISOString()) { pay.expireGroup(p.group_id); throw conflict('Tagihan sudah kedaluwarsa.'); }
    pay.markGroupPaid(p.group_id, { method: 'SIMULASI' });
    return groupView(p.group_id, ctx.user.id);
  });

  // Batalkan tagihan yang BELUM dibayar (bukan pembatalan setelah bayar)
  r.post('/api/payments/:group/cancel', requireAuth('customer'), async (ctx) => {
    const p = db.prepare('SELECT * FROM payments WHERE group_id = ? AND user_id = ?').get(ctx.params.group, ctx.user.id);
    if (!p) throw notFound('Pembayaran tidak ditemukan.');
    if (p.status !== 'pending') throw conflict('Hanya tagihan yang belum dibayar yang bisa dibatalkan.');
    if (p.provider === 'xendit' && p.invoice_id) {
      try { await pay.syncPayment(p); } catch { /* lanjut */ }
      const cur = db.prepare('SELECT status FROM payments WHERE id = ?').get(p.id);
      if (cur.status !== 'pending') throw conflict('Pembayaran ternyata sudah masuk.');
      try { await pay.expireInvoice(p.invoice_id); } catch { /* sudah kedaluwarsa / tidak bisa; stok tetap dikembalikan */ }
    }
    pay.expireGroup(p.group_id, 'cancelled');
    return groupView(p.group_id, ctx.user.id);
  });

  // WEBHOOK XENDIT (tanpa login; diverifikasi lewat header x-callback-token)
  r.post('/api/webhooks/xendit', (ctx) => {
    if (!config.xendit.callbackToken) throw new HttpError(503, 'Webhook belum dikonfigurasi.');
    if (!pay.verifyCallbackToken(ctx.req.headers['x-callback-token'])) throw new HttpError(401, 'Token callback tidak valid.');
    const ev = ctx.body || {};
    const externalId = String(ev.external_id || '');
    const status = String(ev.status || '').toUpperCase();
    if (!externalId || !status) return { ok: true, ignored: 'bukan event invoice' };
    const key = `invoice:${ev.id || externalId}:${status}:${ev.paid_amount ?? ev.amount ?? ""}`;
    const ins = db.prepare('INSERT OR IGNORE INTO webhook_events (provider, event_key, payload, result, received_at) VALUES (?,?,?,?,?)')
      .run('xendit', key, JSON.stringify({ id: ev.id, external_id: externalId, status, amount: ev.amount, paid_amount: ev.paid_amount }), 'received', new Date().toISOString());
    if (!ins.changes) return { ok: true, duplicate: true };
    const p = db.prepare('SELECT * FROM payments WHERE external_id = ?').get(externalId);
    let result = 'unknown_external_id';
    if (p) {
      const out = pay.applyInvoiceStatus(p, ev);
      result = out.ok === false ? out.error : out.late ? (out.restored ? 'paid_restored' : 'paid_late') : out.changed ? 'applied' : 'no_change';
    }
    db.prepare('UPDATE webhook_events SET result = ? WHERE event_key = ?').run(result, key);
    return { ok: true, result };
  });

  r.get('/api/orders', requireAuth('customer'), (ctx) => {
    sweepNoShows();
    const orders = db.prepare(`${ORDER_SELECT} WHERE o.user_id = ? ORDER BY o.id DESC`).all(ctx.user.id);
    return { orders };
  });

  r.get('/api/orders/:id', requireAuth('customer'), (ctx) => {
    sweepNoShows();
    const order = db.prepare(`${ORDER_SELECT} WHERE (o.id = ? OR o.group_id = ?) AND o.user_id = ? ORDER BY o.id LIMIT 1`).get(Number(ctx.params.id) || 0, ctx.params.id, ctx.user.id);
    if (!order) throw notFound('Pesanan tidak ditemukan.');
    const v = groupView(order.group_id, ctx.user.id);
    const review = db.prepare('SELECT rating, comment, updated_at FROM reviews WHERE group_id = ?').get(order.group_id) || null;
    return { order, group: v, review };
  });

  // Tombol "Saya terlambat": hanya memberi tahu merchant, TIDAK mengubah aturan no-show.
  r.post('/api/orders/:id/late', requireAuth('customer'), (ctx) => {
    sweepNoShows();
    const o = db.prepare('SELECT group_id FROM orders WHERE (id = ? OR group_id = ?) AND user_id = ? LIMIT 1').get(Number(ctx.params.id) || 0, ctx.params.id, ctx.user.id);
    const res = o && db.prepare("UPDATE orders SET late_notice = 1 WHERE group_id = ? AND user_id = ? AND status = 'paid'").run(o.group_id, ctx.user.id);
    if (!res || !res.changes) throw notFound('Pesanan aktif tidak ditemukan.');
    return { ok: true, message: 'Merchant diberi tahu. Pesanan tetap hangus jika lewat jam pickup.' };
  });

  // MERCHANT: pesanan masuk (hanya yang sudah dibayar)
  r.get('/api/merchant/orders', requireAuth('merchant'), (ctx) => {
    sweepNoShows();
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    const rows = db.prepare(`${ORDER_SELECT} WHERE m.id = ? AND o.status IN ${PAID_STATES} ORDER BY o.id DESC`).all(m.id);
    return { orders: rows.map(forMerchant) };
  });

  r.get('/api/merchant/sales', requireAuth('merchant'), (ctx) => {
    sweepNoShows();
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    const rows = db.prepare(`SELECT o.id, o.qty, o.total, o.status, COALESCE(o.paid_at, o.created_at) AS created_at, b.id AS box_id, b.title, b.kind
      FROM orders o JOIN boxes b ON b.id = o.box_id WHERE b.merchant_id = ? AND o.status IN ${PAID_STATES} ORDER BY o.id DESC`).all(m.id);
    const sum = { orders: rows.length, units: 0, revenue: 0, picked_up: 0, picked_revenue: 0, awaiting: 0, awaiting_revenue: 0, no_show: 0, no_show_revenue: 0 };
    const byBox = new Map(); const byDay = new Map();
    for (const o of rows) {
      sum.units += o.qty; sum.revenue += o.total;
      if (o.status === 'picked_up') { sum.picked_up++; sum.picked_revenue += o.total; }
      else if (o.status === 'paid') { sum.awaiting++; sum.awaiting_revenue += o.total; }
      else { sum.no_show++; sum.no_show_revenue += o.total; }
      const b = byBox.get(o.box_id) || { box_id: o.box_id, title: o.title, kind: o.kind, orders: 0, units: 0, revenue: 0, picked_up: 0, no_show: 0 };
      b.orders++; b.units += o.qty; b.revenue += o.total; if (o.status === 'picked_up') b.picked_up++; if (o.status === 'no_show') b.no_show++;
      byBox.set(o.box_id, b);
      const day = o.created_at.slice(0, 10); const d = byDay.get(day) || { date: day, orders: 0, revenue: 0 };
      d.orders++; d.revenue += o.total; byDay.set(day, d);
    }
    const stock = db.prepare('SELECT COALESCE(SUM(stock),0) n FROM boxes WHERE merchant_id = ? AND active = 1').get(m.id).n;
    return { summary: { ...sum, stock_left: stock }, by_box: [...byBox.values()].sort((a, b) => b.revenue - a.revenue),
      by_day: [...byDay.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 14) };
  });

  // MERCHANT: konfirmasi pickup (QR atau 6 digit). Satu kode menyelesaikan SEMUA pesanan lunas dalam satu pembayaran.
  r.post('/api/orders/pickup', requireAuth('merchant'), (ctx) => {
    sweepNoShows();
    const { token, code } = ctx.body;
    if (!token && !code) throw bad('Kirim "token" (hasil scan QR) atau "code" (6 digit).');
    const m = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(ctx.user.id);
    const field = token ? 'o.qr_token' : 'o.pickup_code';
    const order = db.prepare(`${ORDER_SELECT} WHERE ${field} = ? AND m.id = ? AND o.status = 'paid' ORDER BY o.id LIMIT 1`).get(String(token || code), m.id);
    if (!order) throw notFound('Kode tidak cocok dengan pesanan aktif di toko kamu.');
    const ids = db.transaction(() => {
      const list = db.prepare("SELECT id FROM orders WHERE group_id = ? AND status = 'paid'").all(order.group_id).map((x) => x.id);
      const now = new Date().toISOString();
      for (const id of list) db.prepare("UPDATE orders SET status='picked_up', picked_up_at=? WHERE id=?").run(now, id);
      return list;
    });
    const orders = ids.map((id) => forMerchant(db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).get(id)));
    return { order: orders[0], orders };
  });

  r.get('/api/_reminders/scan', requireAuth('admin'), () => { scanPickupReminders(); return { ok: true }; });
};
