const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { scanPickupReminders, scanReviewRequests } = require('../lib/notify');

module.exports = (r) => {
  r.get('/api/notifications', requireAuth('customer', 'merchant'), (ctx) => {
    try { scanPickupReminders(); scanReviewRequests(); } catch { /* tidak kritis */ }
    const rows = db.prepare('SELECT id, kind, params, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(ctx.user.id)
      .map((n) => ({ ...n, params: JSON.parse(n.params || '{}') }));
    return { notifications: rows, unread: db.prepare('SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND read_at IS NULL').get(ctx.user.id).n };
  });
  r.post('/api/notifications/read', requireAuth('customer', 'merchant'), (ctx) => {
    const now = new Date().toISOString();
    if (Array.isArray(ctx.body.ids) && ctx.body.ids.length) {
      for (const id of ctx.body.ids.slice(0, 100)) db.prepare('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL').run(now, Number(id) || 0, ctx.user.id);
    } else db.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(now, ctx.user.id);
    return { ok: true };
  });
};
