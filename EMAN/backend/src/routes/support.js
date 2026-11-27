const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { bad, notFound, str } = require('../lib/http');

const CATS = ['verifikasi', 'listing', 'pesanan', 'pembayaran', 'teknis', 'komplain_merchant', 'komplain_customer', 'lainnya'];
const CUSTOMER_CATS = ['pesanan', 'pembayaran', 'komplain_merchant', 'teknis', 'lainnya'];
const now = () => new Date().toISOString();

function load(ctx) {
  const t = db.prepare(`SELECT t.*, u.name AS user_name, u.role AS user_role, m.shop_name FROM tickets t JOIN users u ON u.id = t.user_id
    LEFT JOIN merchants m ON m.user_id = u.id WHERE t.id = ?`).get(ctx.params.id);
  if (!t || (ctx.user.role !== 'admin' && t.user_id !== ctx.user.id)) throw notFound('Aduan tidak ditemukan.');
  return t;
}
const body = (v) => str(v, 'Pesan', { max: 2000 });

module.exports = (r) => {
  const auth = requireAuth('merchant', 'customer', 'admin');

  r.get('/api/support/tickets', auth, (ctx) => {
    const admin = ctx.user.role === 'admin';
    const st = ['open', 'resolved'].includes(ctx.query.status) ? ctx.query.status : null;
    const rows = db.prepare(`SELECT t.*, u.name AS user_name, u.role AS user_role, m.shop_name,
        (SELECT body FROM ticket_messages WHERE ticket_id = t.id ORDER BY id DESC LIMIT 1) AS last_message
      FROM tickets t JOIN users u ON u.id = t.user_id LEFT JOIN merchants m ON m.user_id = u.id
      WHERE ${admin ? '1=1' : 't.user_id = ?'} ${st ? 'AND t.status = ?' : ''} ORDER BY t.updated_at DESC LIMIT 200`)
      .all(...(admin ? [] : [ctx.user.id]), ...(st ? [st] : []));
    return { tickets: rows };
  });

  // jumlah pesan belum dibaca (untuk titik notifikasi)
  r.get('/api/support/unread', auth, (ctx) => {
    const admin = ctx.user.role === 'admin';
    const row = admin
      ? db.prepare('SELECT COUNT(*) n FROM tickets WHERE unread_admin = 1').get()
      : db.prepare('SELECT COUNT(*) n FROM tickets WHERE user_id = ? AND unread_user = 1').get(ctx.user.id);
    return { unread: row.n };
  });

  // Merchant maupun customer boleh mengirim aduan / komplain ke admin
  r.post('/api/support/tickets', requireAuth('merchant', 'customer'), (ctx) => {
    const subject = str(ctx.body.subject, 'Judul aduan', { max: 120 });
    const isCust = ctx.user.role === 'customer';
    const okCats = isCust ? CUSTOMER_CATS : CATS.filter((c) => c !== 'komplain_merchant');
    const category = okCats.includes(ctx.body.category) ? ctx.body.category : 'lainnya';
    const text = body(ctx.body.message);
    const ref = String(ctx.body.order_ref || '').trim().slice(0, 80) || null;
    const id = db.transaction(() => {
      const t = Number(db.prepare('INSERT INTO tickets (user_id, subject, category, order_ref, unread_admin) VALUES (?,?,?,?,1)').run(ctx.user.id, subject, category, ref).lastInsertRowid);
      db.prepare('INSERT INTO ticket_messages (ticket_id, sender_role, sender_id, body) VALUES (?, ?, ?, ?)').run(t, ctx.user.role, ctx.user.id, text);
      return t;
    });
    ctx.status = 201;
    return { id };
  });

  r.get('/api/support/tickets/:id', auth, (ctx) => {
    const ticket = load(ctx);
    db.prepare(`UPDATE tickets SET ${ctx.user.role === 'admin' ? 'unread_admin' : 'unread_user'} = 0 WHERE id = ?`).run(ticket.id);
    const messages = db.prepare('SELECT id, sender_role, body, created_at FROM ticket_messages WHERE ticket_id = ? ORDER BY id').all(ticket.id);
    return { ticket, messages };
  });

  r.post('/api/support/tickets/:id/messages', auth, (ctx) => {
    const ticket = load(ctx);
    const text = body(ctx.body.body);
    const fromAdmin = ctx.user.role === 'admin';
    db.transaction(() => {
      db.prepare('INSERT INTO ticket_messages (ticket_id, sender_role, sender_id, body) VALUES (?,?,?,?)').run(ticket.id, ctx.user.role, ctx.user.id, text);
      // balasan merchant membuka kembali aduan yang sudah selesai
      db.prepare(`UPDATE tickets SET updated_at = ?, status = 'open', ${fromAdmin ? 'unread_user' : 'unread_admin'} = 1 WHERE id = ?`).run(now(), ticket.id);
    });
    ctx.status = 201;
    return { ok: true };
  });

  r.post('/api/support/tickets/:id/resolve', auth, (ctx) => {
    const ticket = load(ctx);
    db.prepare(`UPDATE tickets SET status = 'resolved', updated_at = ?, ${ctx.user.role === 'admin' ? 'unread_user' : 'unread_admin'} = 1 WHERE id = ?`).run(now(), ticket.id);
    return { ok: true };
  });
};
