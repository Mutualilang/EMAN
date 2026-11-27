// Pembayaran: Xendit Invoice (QRIS, transfer/VA, e-wallet, kartu) + mode simulasi untuk development.
// Alur: checkout membuat pesanan 'pending' + invoice. Xendit memanggil webhook saat PAID/EXPIRED,
// lalu pesanan menjadi LUNAS ('paid') otomatis. Stok ditahan selama invoice belum kedaluwarsa.
const crypto = require('node:crypto');
const db = require('../db');
const config = require('../config');
const { notify } = require('./notify');

const XENDIT = config.xendit;
const mode = () => (XENDIT.secretKey ? 'xendit' : 'sim');

// Pilihan metode di Eman -> channel Xendit (opsional; kalau channel belum aktif di akunmu, dicoba lagi tanpa batasan)
const METHOD_CHANNELS = {
  qris: ['QRIS'],
  transfer: ['BCA', 'BNI', 'BRI', 'MANDIRI', 'PERMATA', 'BSI'],
  card: ['CREDIT_CARD'],
};

const authHeader = () => 'Basic ' + Buffer.from(XENDIT.secretKey + ':').toString('base64');

async function xenditFetch(path, { method = 'GET', body } = {}) {
  const res = await fetch(XENDIT.apiBase + path, {
    method,
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  let data = null;
  try { data = await res.json(); } catch { /* bukan JSON */ }
  if (!res.ok) {
    const err = new Error((data && (data.message || data.error_code)) || `Xendit HTTP ${res.status}`);
    err.status = res.status; err.data = data; throw err;
  }
  return data;
}

async function createInvoice({ externalId, amount, description, email, name, expiresAt, payMethod, successUrl, failureUrl }) {
  const duration = Math.max(60, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
  const base = {
    external_id: externalId, amount, currency: 'IDR', description,
    invoice_duration: duration, payer_email: email,
    customer: { given_names: name || 'Pelanggan Eman', email },
    success_redirect_url: successUrl, failure_redirect_url: failureUrl,
  };
  const channels = XENDIT.restrictMethods ? METHOD_CHANNELS[payMethod] : null;
  try {
    return await xenditFetch('/v2/invoices', { method: 'POST', body: channels ? { ...base, payment_methods: channels } : base });
  } catch (e) {
    // channel belum aktif di akun Xendit -> ulangi tanpa pembatasan
    if (channels && (e.status === 400 || e.status === 422)) return xenditFetch('/v2/invoices', { method: 'POST', body: base });
    throw e;
  }
}
const getInvoice = (id) => xenditFetch('/v2/invoices/' + encodeURIComponent(id));
const expireInvoice = (id) => xenditFetch(`/invoices/${encodeURIComponent(id)}/expire!`, { method: 'POST' });

// Token callback dari Dashboard Xendit (header x-callback-token). Dibandingkan dengan timing-safe.
function verifyCallbackToken(headerValue) {
  if (!XENDIT.callbackToken) return false;
  const a = crypto.createHash('sha256').update(String(headerValue || '')).digest();
  const b = crypto.createHash('sha256').update(XENDIT.callbackToken).digest();
  return crypto.timingSafeEqual(a, b);
}

const newGroupId = () => 'G' + crypto.randomBytes(6).toString('hex');

// ---- perubahan status (semuanya idempotent) ----
function markGroupPaid(groupId, { method = null, amount = null, paidAt = null, provider = null } = {}) {
  const at = paidAt || new Date().toISOString();
  return db.transaction(() => {
    const pay = db.prepare('SELECT * FROM payments WHERE group_id = ?').get(groupId);
    if (!pay) return { changed: false, reason: 'unknown' };
    if (pay.status === 'paid') return { changed: false, reason: 'already_paid', payment: pay };
    const orders = db.prepare('SELECT o.*, b.pickup_end, b.stock, b.active FROM orders o JOIN boxes b ON b.id = o.box_id WHERE o.group_id = ?').all(groupId);
    const nowIso = new Date().toISOString();
    let late = false;
    if (pay.status === 'expired' || pay.status === 'cancelled') {
      // Uang masuk setelah tagihan kedaluwarsa/dibatalkan: pulihkan pesanan bila stok dan jam pickup masih memungkinkan.
      const ok = orders.every((o) => o.pickup_end > nowIso && o.stock >= o.qty && o.active);
      if (!ok) {
        db.prepare("UPDATE payments SET status = 'paid_late', paid_method = ?, paid_amount = ?, paid_at = ?, note = ?, updated_at = ? WHERE id = ?")
          .run(method, amount, at, 'Pembayaran masuk setelah tagihan kedaluwarsa dan pesanan tidak bisa dipulihkan. Perlu penanganan manual (refund).', nowIso, pay.id);
        return { changed: true, late: true, restored: false, payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(pay.id) };
      }
      for (const o of orders) db.prepare('UPDATE boxes SET stock = stock - ? WHERE id = ?').run(o.qty, o.box_id);
      late = true;
    }
    db.prepare("UPDATE orders SET status = 'paid', payment_status = 'paid', paid_at = ? WHERE group_id = ? AND status IN ('pending','expired')").run(at, groupId);
    db.prepare("UPDATE payments SET status = 'paid', paid_method = ?, paid_amount = ?, paid_at = ?, updated_at = ? WHERE id = ?")
      .run(method, amount ?? pay.amount, at, nowIso, pay.id);
    notify(pay.user_id, 'payment_paid', groupId, { group_id: groupId, amount: pay.amount }, '#/orders/' + groupId);
    return { changed: true, late, restored: late, payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(pay.id) };
  });
}

// Tagihan kedaluwarsa / dibatalkan: pesanan 'pending' -> 'expired', stok dikembalikan.
function expireGroup(groupId, newStatus = 'expired') {
  return db.transaction(() => {
    const pay = db.prepare('SELECT * FROM payments WHERE group_id = ?').get(groupId);
    if (!pay || pay.status !== 'pending') return { changed: false };
    const orders = db.prepare("SELECT * FROM orders WHERE group_id = ? AND status = 'pending'").all(groupId);
    for (const o of orders) db.prepare('UPDATE boxes SET stock = stock + ? WHERE id = ?').run(o.qty, o.box_id);
    db.prepare("UPDATE orders SET status = 'expired', payment_status = 'expired' WHERE group_id = ? AND status = 'pending'").run(groupId);
    db.prepare('UPDATE payments SET status = ?, updated_at = ? WHERE id = ?').run(newStatus, new Date().toISOString(), pay.id);
    if (newStatus === 'expired') notify(pay.user_id, 'payment_expired', groupId, { group_id: groupId }, '#/orders/' + groupId);
    return { changed: true };
  });
}

// Terapkan status invoice dari Xendit (dari webhook atau dari cek manual)
function applyInvoiceStatus(pay, inv) {
  const st = String(inv.status || '').toUpperCase();
  if (st === 'PAID' || st === 'SETTLED') {
    const paidAmount = Number(inv.paid_amount ?? inv.amount);
    if (!(paidAmount >= pay.amount)) return { ok: false, error: 'amount_mismatch' };
    const method = [inv.payment_method, inv.payment_channel].filter(Boolean).join(' ') || null;
    return { ok: true, ...markGroupPaid(pay.group_id, { method, amount: paidAmount, paidAt: inv.paid_at ? new Date(inv.paid_at).toISOString() : null }) };
  }
  if (st === 'EXPIRED') return { ok: true, ...expireGroup(pay.group_id) };
  return { ok: true, changed: false };
}

// Sinkronkan satu pembayaran pending dengan Xendit (dipakai tombol "Cek status" & sweeper)
async function syncPayment(pay) {
  if (pay.provider !== 'xendit' || !pay.invoice_id || !XENDIT.secretKey) return { changed: false };
  const inv = await getInvoice(pay.invoice_id);
  return applyInvoiceStatus(pay, inv);
}

// Dipanggil berkala: tagihan yang lewat batas waktu dicek ke Xendit dulu (bisa saja sudah dibayar), lalu dikedaluwarsakan.
let sweeping = false;
async function sweepPayments() {
  if (sweeping) return; sweeping = true;
  try {
    const nowIso = new Date().toISOString();
    const grace = new Date(Date.now() - 120_000).toISOString(); // beri jeda 2 menit untuk webhook yang terlambat
    const due = db.prepare("SELECT * FROM payments WHERE status = 'pending' AND expires_at < ?").all(grace);
    for (const p of due) {
      try { if (p.provider === 'xendit') await syncPayment(p); } catch (e) { console.error('[payments] sync gagal:', e.message); }
      const cur = db.prepare('SELECT status FROM payments WHERE id = ?').get(p.id);
      if (cur && cur.status === 'pending') expireGroup(p.group_id);
    }
    // pembayaran simulasi tidak punya Xendit: kedaluwarsa tepat waktu
    for (const p of db.prepare("SELECT * FROM payments WHERE status = 'pending' AND provider != 'xendit' AND expires_at < ?").all(nowIso)) expireGroup(p.group_id);
  } finally { sweeping = false; }
}

module.exports = { mode, createInvoice, getInvoice, expireInvoice, verifyCallbackToken, newGroupId, markGroupPaid, expireGroup, applyInvoiceStatus, syncPayment, sweepPayments };
