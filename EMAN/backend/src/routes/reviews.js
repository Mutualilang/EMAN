const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { bad, notFound, int } = require('../lib/http');

// "Budi Santoso" -> "Budi S."
const shortName = (n, deleted) => {
  if (deleted || !n) return 'Pengguna Eman';
  const p = String(n).trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[1][0].toUpperCase()}.` : p[0];
};

function summary(merchantId) {
  const rows = db.prepare('SELECT rating, COUNT(*) n FROM reviews WHERE merchant_id = ? GROUP BY rating').all(merchantId);
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; let count = 0, sum = 0;
  for (const x of rows) { dist[x.rating] = x.n; count += x.n; sum += x.rating * x.n; }
  return { average: count ? Math.round((sum / count) * 10) / 10 : null, count, distribution: dist };
}
const list = (merchantId) => db.prepare(`SELECT rv.id, rv.rating, rv.comment, rv.created_at, rv.updated_at, u.name, u.deleted_at
  FROM reviews rv JOIN users u ON u.id = rv.user_id WHERE rv.merchant_id = ? ORDER BY rv.id DESC LIMIT 100`).all(merchantId)
  .map((x) => ({ id: x.id, rating: x.rating, comment: x.comment, created_at: x.created_at, name: shortName(x.name, x.deleted_at) }));

module.exports = (r) => {
  // Publik
  r.get('/api/merchants/:id/reviews', (ctx) => {
    if (!db.prepare('SELECT 1 FROM merchants WHERE id = ?').get(ctx.params.id)) throw notFound('Toko tidak ditemukan.');
    return { ...summary(ctx.params.id), reviews: list(ctx.params.id) };
  });

  // Customer: beri / ubah ulasan setelah pesanan selesai diambil (satu ulasan per pembayaran)
  r.post('/api/orders/:id/review', requireAuth('customer'), (ctx) => {
    const o = db.prepare(`SELECT o.group_id, b.merchant_id FROM orders o JOIN boxes b ON b.id = o.box_id
      WHERE (o.id = ? OR o.group_id = ?) AND o.user_id = ? AND o.status = 'picked_up' LIMIT 1`).get(Number(ctx.params.id) || 0, ctx.params.id, ctx.user.id);
    if (!o) throw bad('Ulasan hanya bisa diberikan setelah pesanan selesai diambil.');
    const rating = int(ctx.body.rating, 'Bintang', { min: 1, max: 5 });
    const comment = String(ctx.body.comment || '').trim().slice(0, 500);
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO reviews (group_id, user_id, merchant_id, rating, comment, created_at, updated_at) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(group_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, updated_at = excluded.updated_at`)
      .run(o.group_id, ctx.user.id, o.merchant_id, rating, comment, now, now);
    ctx.status = 201;
    return { review: { rating, comment }, ...summary(o.merchant_id) };
  });

  // Merchant: lihat ulasan tokonya
  r.get('/api/merchant/reviews', requireAuth('merchant'), (ctx) => {
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    return { ...summary(m.id), reviews: list(m.id) };
  });

  // Admin: moderasi ulasan yang melanggar
  r.get('/api/admin/reviews', requireAuth('admin'), () => ({
    reviews: db.prepare(`SELECT rv.id, rv.rating, rv.comment, rv.created_at, m.shop_name, u.name AS customer_name
      FROM reviews rv JOIN merchants m ON m.id = rv.merchant_id JOIN users u ON u.id = rv.user_id ORDER BY rv.id DESC LIMIT 200`).all() }));
  r.delete('/api/admin/reviews/:id', requireAuth('admin'), (ctx) => {
    if (!db.prepare('DELETE FROM reviews WHERE id = ?').run(ctx.params.id).changes) throw notFound('Ulasan tidak ditemukan.');
    return { ok: true };
  });
};
