const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { notFound } = require('../lib/http');

// Toko favorit milik customer. Hanya customer yang punya favorit.
module.exports = (r) => {
  const auth = requireAuth('customer');
  const mid = (ctx) => {
    const m = db.prepare('SELECT id FROM merchants WHERE id = ? AND onboarded = 1').get(+ctx.params.id);
    if (!m) throw notFound('Toko tidak ditemukan.');
    return m.id;
  };

  r.get('/api/favorites', auth, (ctx) => {
    const now = new Date().toISOString();
    const shops = db.prepare(`SELECT m.id, m.shop_name, m.category, m.address, m.city,
        (SELECT COUNT(*) FROM boxes b WHERE b.merchant_id = m.id AND b.active = 1 AND b.stock > 0 AND b.pickup_end > ?) AS open_listings
      FROM favorites f JOIN merchants m ON m.id = f.merchant_id WHERE f.user_id = ? ORDER BY f.created_at DESC`).all(now, ctx.user.id);
    return { shops };
  });
  r.get('/api/favorites/ids', auth, (ctx) => ({ ids: db.prepare('SELECT merchant_id FROM favorites WHERE user_id = ?').all(ctx.user.id).map((x) => x.merchant_id) }));
  r.put('/api/favorites/:id', auth, (ctx) => { db.prepare('INSERT OR IGNORE INTO favorites (user_id, merchant_id) VALUES (?,?)').run(ctx.user.id, mid(ctx)); return { ok: true }; });
  r.delete('/api/favorites/:id', auth, (ctx) => { db.prepare('DELETE FROM favorites WHERE user_id = ? AND merchant_id = ?').run(ctx.user.id, +ctx.params.id); return { ok: true }; });
};
