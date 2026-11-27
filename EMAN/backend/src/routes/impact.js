const db = require('../db');
const { requireAuth } = require('../lib/auth');

// Asumsi estimasi (ditampilkan di UI): 1 porsi ≈ 0,35 kg makanan; 1 kg makanan terbuang ≈ 2,5 kg CO2e.
const KG_PER_PORTION = 0.35;
const CO2E_PER_KG = 2.5;

const calc = (portions, savings) => {
  const kg = Math.round(portions * KG_PER_PORTION * 100) / 100;
  return { portions, savings: Math.max(0, savings), weight_kg: kg, co2e_kg: Math.round(kg * CO2E_PER_KG * 10) / 10 };
};
const SUMS = "COALESCE(SUM(o.qty),0) p, COALESCE(SUM(b.original_value * o.qty - o.total),0) s";

module.exports = (r) => {
  r.get('/api/impact', requireAuth('customer'), (ctx) => {
    const t = db.prepare(`SELECT ${SUMS}, COUNT(DISTINCT o.group_id) n FROM orders o JOIN boxes b ON b.id = o.box_id WHERE o.user_id = ? AND o.status = 'picked_up'`).get(ctx.user.id);
    const shops = db.prepare("SELECT COUNT(DISTINCT b.merchant_id) n FROM orders o JOIN boxes b ON b.id = o.box_id WHERE o.user_id = ? AND o.status = 'picked_up'").get(ctx.user.id).n;
    const months = db.prepare(`SELECT substr(o.picked_up_at,1,7) month, ${SUMS} FROM orders o JOIN boxes b ON b.id = o.box_id
      WHERE o.user_id = ? AND o.status = 'picked_up' AND o.picked_up_at IS NOT NULL GROUP BY month ORDER BY month DESC LIMIT 12`).all(ctx.user.id)
      .map((x) => ({ month: x.month, ...calc(x.p, x.s) }));
    const waiting = db.prepare("SELECT COALESCE(SUM(qty),0) n FROM orders WHERE user_id = ? AND status = 'paid'").get(ctx.user.id).n;
    return { ...calc(t.p, t.s), pickups: t.n, shops, waiting_portions: waiting, months,
      assumptions: { kg_per_portion: KG_PER_PORTION, co2e_per_kg: CO2E_PER_KG } };
  });

  // Dampak seluruh komunitas Eman (publik, untuk landing page)
  r.get('/api/impact/community', () => {
    const t = db.prepare(`SELECT ${SUMS} FROM orders o JOIN boxes b ON b.id = o.box_id WHERE o.status = 'picked_up'`).get();
    const shops = db.prepare('SELECT COUNT(*) n FROM merchants WHERE verified = 1').get().n;
    return { ...calc(t.p, t.s), shops };
  });
};
