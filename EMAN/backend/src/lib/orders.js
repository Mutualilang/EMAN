const db = require('../db');

// Aturan Eman: pembayaran dilakukan di awal. Pesanan yang lewat jam pickup dan tidak diambil = no-show,
// dana HANGUS / tidak dikembalikan (tanpa pengecualian). Dipanggil berkala & sebelum membaca pesanan.
function sweepNoShows() {
  const now = new Date().toISOString();
  return db.prepare(`
    UPDATE orders SET status = 'no_show', payment_status = 'forfeited'
    WHERE status = 'paid'
      AND box_id IN (SELECT id FROM boxes WHERE pickup_end < ?)
  `).run(now).changes;
}

const ORDER_SELECT = `
  SELECT o.*, b.title AS box_title, b.kind AS box_kind, b.pickup_start, b.pickup_end,
         m.id AS merchant_id, m.shop_name, m.address AS shop_address, u.name AS customer_name,
         p.invoice_url AS pay_url, p.expires_at AS pay_expires_at, p.provider AS pay_provider, p.status AS pay_status
  FROM orders o
  JOIN boxes b ON b.id = o.box_id
  JOIN merchants m ON m.id = b.merchant_id
  JOIN users u ON u.id = o.user_id
  LEFT JOIN payments p ON p.group_id = o.group_id
`;

// Strike = jumlah pesanan (per grup checkout) yang hangus karena tidak diambil. Hanya dicatat, tanpa denda.
const STRIKE_LIMIT = 3;
function strikesOf(userId) {
  return db.prepare("SELECT COUNT(DISTINCT COALESCE(group_id, id)) n FROM orders WHERE user_id = ? AND status = 'no_show'").get(userId).n;
}

module.exports = { sweepNoShows, ORDER_SELECT, strikesOf, STRIKE_LIMIT };
