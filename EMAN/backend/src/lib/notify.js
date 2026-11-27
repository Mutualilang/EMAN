// Notifikasi dalam aplikasi. Teks dirender di klien (ID/EN) dari kind + params.
const db = require('../db');

function notify(userId, kind, ref, params = {}, link = null) {
  try {
    db.prepare('INSERT OR IGNORE INTO notifications (user_id, kind, ref, params, link, created_at) VALUES (?,?,?,?,?,?)')
      .run(userId, kind, String(ref), JSON.stringify(params), link, new Date().toISOString());
  } catch (e) { console.error('[notify]', e.message); }
}

const MIN = 60_000;
// Pengingat jadwal pickup untuk pesanan LUNAS (satu kelompok = satu pengingat). Idempotent lewat UNIQUE(user_id,kind,ref).
function scanPickupReminders(now = Date.now()) {
  const rows = db.prepare(`SELECT o.group_id, o.user_id, MIN(b.pickup_start) AS ps, MAX(b.pickup_end) AS pe, m.shop_name
    FROM orders o JOIN boxes b ON b.id = o.box_id JOIN merchants m ON m.id = b.merchant_id JOIN users u ON u.id = o.user_id
    WHERE o.status = 'paid' AND u.remind_pickup = 1 AND u.deleted_at IS NULL GROUP BY o.group_id`).all();
  for (const g of rows) {
    const start = Date.parse(g.ps), end = Date.parse(g.pe);
    const p = { group_id: g.group_id, shop: g.shop_name, start: g.ps, end: g.pe };
    const link = '#/orders/' + g.group_id;
    if (now >= end) continue;
    if (now >= start - 30 * MIN && now < start) notify(g.user_id, 'pickup_soon', g.group_id, p, link);
    if (now >= start) notify(g.user_id, 'pickup_open', g.group_id, p, link);
    if (now >= start && end - start > 60 * MIN && now >= end - 60 * MIN) notify(g.user_id, 'pickup_closing', g.group_id, p, link);
  }
}

function scanReviewRequests() {
  const rows = db.prepare(`SELECT o.group_id, o.user_id, m.shop_name FROM orders o JOIN boxes b ON b.id = o.box_id
    JOIN merchants m ON m.id = b.merchant_id WHERE o.status = 'picked_up' AND o.picked_up_at > ? GROUP BY o.group_id`)
    .all(new Date(Date.now() - 7 * 86400_000).toISOString());
  for (const g of rows) notify(g.user_id, 'review_request', g.group_id, { group_id: g.group_id, shop: g.shop_name }, '#/orders/' + g.group_id);
}

module.exports = { notify, scanPickupReminders, scanReviewRequests };
