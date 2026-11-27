const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { bad, notFound, conflict } = require('../lib/http');
const { sweepNoShows, ORDER_SELECT, strikesOf, STRIKE_LIMIT } = require('../lib/orders');

module.exports = (r) => {
  const DOCS = ['Nomor Induk Berusaha (NIB)', 'Sertifikat halal', 'Foto tampak depan toko yang jelas', 'Foto dapur / tempat produksi', 'Izin PIRT / izin edar', 'Bukti kepemilikan rekening'];
  const merchantRows = (where, args = []) => db.prepare(`
      SELECT m.*, u.name AS owner_name, u.email FROM merchants m JOIN users u ON u.id = m.user_id
      WHERE ${where} AND m.onboarded = 1 ORDER BY m.id DESC`).all(...args)
    .map(({ bank_account_number, ...m }) => ({
      ...m, bank_account_number: '****' + String(bank_account_number || '').slice(-4),
      open_days: m.open_days ? JSON.parse(m.open_days) : [], open_hours: m.open_hours ? JSON.parse(m.open_hours) : {},
      review_docs: m.review_docs ? JSON.parse(m.review_docs) : [],
      docs: db.prepare('SELECT id, label, path, created_at FROM merchant_docs WHERE merchant_id = ? ORDER BY id DESC').all(m.id),
    }));

  // Daftar merchant. ?status=pending (default, menunggu diperiksa) | verified | returned (ditolak / diminta dokumen, menunggu merchant)
  r.get('/api/admin/merchants', requireAuth('admin'), (ctx) => {
    const st = ctx.query.status;
    const merchants = st === 'verified' ? merchantRows('m.verified = 1')
      : st === 'returned' ? merchantRows("m.verified = 0 AND m.review_status IN ('rejected','needs_docs')")
      : merchantRows("m.verified = 0 AND m.review_status = 'pending'");
    return { merchants, doc_options: DOCS };
  });

  // Keputusan verifikasi: approve | reject | need_docs. Reject / need_docs WAJIB memberi alasan; alasan dikirim ke merchant lewat Chat admin.
  r.post('/api/admin/merchants/:id/review', requireAuth('admin'), (ctx) => {
    const m = db.prepare('SELECT m.*, u.id AS uid FROM merchants m JOIN users u ON u.id = m.user_id WHERE m.id = ?').get(ctx.params.id);
    if (!m) throw notFound('Merchant tidak ditemukan.');
    if (!m.onboarded) throw conflict('Merchant belum melengkapi data toko.');
    const decision = ctx.body.decision;
    if (decision === 'approve') {
      db.prepare("UPDATE merchants SET verified = 1, review_status = 'pending', review_note = NULL, review_docs = NULL, reviewed_at = ? WHERE id = ?").run(new Date().toISOString(), m.id);
      return { ok: true, verified: true };
    }
    if (decision !== 'reject' && decision !== 'need_docs') throw bad('Keputusan tidak valid.');
    const note = String(ctx.body.note || '').trim();
    if (note.length < 10) throw bad('Alasan wajib diisi (minimal 10 karakter) agar merchant tahu apa yang harus diperbaiki.');
    if (note.length > 600) throw bad('Alasan maksimal 600 karakter.');
    let docs = [];
    if (decision === 'need_docs') {
      docs = (Array.isArray(ctx.body.docs) ? ctx.body.docs : []).map((d) => String(d).trim().slice(0, 60)).filter(Boolean).slice(0, 10);
      if (!docs.length) throw bad('Pilih atau tulis minimal satu dokumen tambahan yang dibutuhkan.');
    }
    const status = decision === 'reject' ? 'rejected' : 'needs_docs';
    const subject = decision === 'reject' ? 'Pengajuan toko tidak disetujui' : 'Dokumen tambahan dibutuhkan untuk verifikasi toko';
    const text = decision === 'reject'
      ? `Pengajuan tokomu belum disetujui.\n\nAlasan: ${note}\n\nPerbaiki data di tab Profil toko lalu kirim ulang, atau balas pesan ini jika ada pertanyaan.`
      : `Admin membutuhkan dokumen tambahan untuk memverifikasi tokomu:\n- ${docs.join('\n- ')}\n\nCatatan: ${note}\n\nUnggah dokumennya di tab Profil toko, lalu kirim ulang.`;
    db.transaction(() => {
      db.prepare('UPDATE merchants SET verified = 0, review_status = ?, review_note = ?, review_docs = ?, reviewed_at = ? WHERE id = ?')
        .run(status, note, docs.length ? JSON.stringify(docs) : null, new Date().toISOString(), m.id);
      const t = Number(db.prepare('INSERT INTO tickets (user_id, subject, category, unread_admin, unread_user) VALUES (?,?,?,0,1)').run(m.uid, subject, 'verifikasi').lastInsertRowid);
      db.prepare("INSERT INTO ticket_messages (ticket_id, sender_role, sender_id, body) VALUES (?, 'admin', ?, ?)").run(t, ctx.user.id, text);
    });
    return { ok: true, status };
  });

  // Cabut verifikasi (merchant aktif): alasan wajib dan dikirim ke merchant. Menyetujui lewat /review.
  r.post('/api/admin/merchants/:id/verify', requireAuth('admin'), (ctx) => {
    if (ctx.body.verified !== false) throw bad('Gunakan /review untuk menyetujui.');
    const m = db.prepare('SELECT m.*, u.id AS uid FROM merchants m JOIN users u ON u.id = m.user_id WHERE m.id = ?').get(ctx.params.id);
    if (!m) throw notFound('Merchant tidak ditemukan.');
    const note = String(ctx.body.reason || '').trim();
    if (note.length < 10) throw bad('Alasan pencabutan wajib diisi (minimal 10 karakter) agar merchant tahu apa yang harus diperbaiki.');
    if (note.length > 600) throw bad('Alasan maksimal 600 karakter.');
    db.transaction(() => {
      db.prepare("UPDATE merchants SET verified = 0, review_status = 'rejected', review_note = ?, review_docs = NULL, reviewed_at = ? WHERE id = ?").run(note, new Date().toISOString(), m.id);
      const t = Number(db.prepare('INSERT INTO tickets (user_id, subject, category, unread_admin, unread_user) VALUES (?,?,?,0,1)').run(m.uid, 'Verifikasi tokomu dicabut', 'verifikasi').lastInsertRowid);
      db.prepare("INSERT INTO ticket_messages (ticket_id, sender_role, sender_id, body) VALUES (?, 'admin', ?, ?)")
        .run(t, ctx.user.id, `Verifikasi tokomu dicabut oleh admin.\n\nAlasan: ${note}\n\nListing tidak tampil ke pembeli sampai toko diverifikasi lagi. Perbaiki data di tab Profil toko lalu kirim ulang, atau balas pesan ini jika ada pertanyaan.`);
    });
    return { ok: true, verified: false };
  });

  // Data customer (tanpa data sensitif: tidak ada kata sandi atau token)
  r.get('/api/admin/customers', requireAuth('admin'), (ctx) => {
    sweepNoShows();
    const q = String(ctx.query.q || '').trim().toLowerCase();
    let rows = db.prepare(`SELECT u.id, u.name, u.email, u.created_at,
        COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent,
        SUM(CASE WHEN o.status = 'picked_up' THEN 1 ELSE 0 END) AS picked_up,
        SUM(CASE WHEN o.status = 'no_show' THEN 1 ELSE 0 END) AS no_show,
        MAX(o.created_at) AS last_order
      FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.status IN ('paid','picked_up','no_show')
      WHERE u.role = 'customer' AND u.deleted_at IS NULL GROUP BY u.id ORDER BY u.id DESC`).all();
    rows = rows.map((x) => ({ ...x, strikes: strikesOf(x.id) }));
    if (q) rows = rows.filter((x) => x.name.toLowerCase().includes(q) || x.email.toLowerCase().includes(q));
    const deleted = db.prepare('SELECT COUNT(*) n FROM users WHERE role = ? AND deleted_at IS NOT NULL').get('customer').n;
    return { customers: rows, deleted };
  });
  r.get('/api/admin/customers/:id', requireAuth('admin'), (ctx) => {
    const u = db.prepare("SELECT id, name, email, created_at FROM users WHERE id = ? AND role = 'customer' AND deleted_at IS NULL").get(ctx.params.id);
    if (!u) throw notFound('Data tidak ditemukan.');
    const orders = db.prepare(`SELECT o.id, o.created_at, o.qty, o.total, o.status, o.payment_status, o.pay_method, b.title AS box_title, m.shop_name
      FROM orders o JOIN boxes b ON b.id = o.box_id JOIN merchants m ON m.id = b.merchant_id WHERE o.user_id = ? AND o.status IN ('paid','picked_up','no_show') ORDER BY o.id DESC LIMIT 100`).all(u.id);
    const favorites = db.prepare('SELECT m.shop_name FROM favorites f JOIN merchants m ON m.id = f.merchant_id WHERE f.user_id = ?').all(u.id).map((x) => x.shop_name);
    return { customer: { ...u, strikes: strikesOf(u.id), strike_limit: STRIKE_LIMIT }, orders, favorites };
  });
  // Alasan pengguna menghapus akun (tanpa identitas)
  r.get('/api/admin/deletions', requireAuth('admin'), () => {
    const rows = db.prepare('SELECT role, reason, detail, created_at FROM account_deletions ORDER BY id DESC LIMIT 200').all();
    const counts = {}; rows.forEach((x) => { counts[x.reason] = (counts[x.reason] || 0) + 1; });
    return { deletions: rows, counts };
  });

  // Ringkasan platform
  r.get('/api/admin/stats', requireAuth('admin'), (ctx) => {
    sweepNoShows();
    const one = (sql) => db.prepare(sql).get();
    return {
      merchants_verified: one('SELECT COUNT(*) n FROM merchants WHERE verified = 1').n,
      merchants_pending: one("SELECT COUNT(*) n FROM merchants WHERE verified = 0 AND onboarded = 1 AND review_status = 'pending'").n,
      listings_total: one('SELECT COUNT(*) n FROM boxes').n,
      listings_new: db.prepare('SELECT COUNT(*) n FROM boxes WHERE id > ?').get(Math.max(0, parseInt(ctx.query.after_listing, 10) || 0)).n,
      listing_max_id: one('SELECT COALESCE(MAX(id),0) n FROM boxes').n,
      merchants_incomplete: one('SELECT COUNT(*) n FROM merchants WHERE onboarded = 0').n,
      customers: one("SELECT COUNT(*) n FROM users WHERE role = 'customer'").n,
      listings_active: one("SELECT COUNT(*) n FROM boxes WHERE active = 1 AND stock > 0 AND pickup_end > strftime('%Y-%m-%dT%H:%M:%fZ','now')").n,
      tickets_open: one("SELECT COUNT(*) n FROM tickets WHERE status = 'open'").n,
      orders_total: one("SELECT COUNT(*) n FROM orders WHERE status IN ('paid','picked_up','no_show')").n,
      orders_waiting: one("SELECT COUNT(*) n FROM orders WHERE status = 'paid'").n,
      orders_picked_up: one("SELECT COUNT(*) n FROM orders WHERE status = 'picked_up'").n,
      orders_no_show: one("SELECT COUNT(*) n FROM orders WHERE status = 'no_show'").n,
      revenue: one("SELECT COALESCE(SUM(total),0) n FROM orders WHERE status IN ('paid','picked_up','no_show')").n,
      payments_pending: one("SELECT COUNT(*) n FROM payments WHERE status = 'pending'").n,
      payments_late: one("SELECT COUNT(*) n FROM payments WHERE status = 'paid_late'").n,
      forfeited: one("SELECT COALESCE(SUM(total),0) n FROM orders WHERE payment_status = 'forfeited'").n,
    };
  });

  // Semua transaksi. ?status=paid|picked_up|no_show
  r.get('/api/admin/orders', requireAuth('admin'), (ctx) => {
    sweepNoShows();
    const st = ['pending', 'paid', 'picked_up', 'no_show', 'expired'].includes(ctx.query.status) ? ctx.query.status : null;
    const rows = db.prepare(`${ORDER_SELECT} WHERE ${st ? 'o.status = ?' : "o.status IN ('pending','paid','picked_up','no_show')"} ORDER BY o.id DESC LIMIT 200`).all(...(st ? [st] : []));
    return { orders: rows.map(({ pickup_code, qr_token, pay_url, pay_expires_at, ...o }) => o) };
  });

  // Pembayaran bermasalah: uang masuk setelah tagihan kedaluwarsa dan pesanan tak bisa dipulihkan
  r.get('/api/admin/payments', requireAuth('admin'), (ctx) => {
    const st = ['pending', 'paid', 'expired', 'cancelled', 'paid_late'].includes(ctx.query.status) ? ctx.query.status : null;
    return { payments: db.prepare(`SELECT p.group_id, p.provider, p.amount, p.status, p.paid_method, p.paid_amount, p.paid_at, p.expires_at, p.note, p.created_at, m.shop_name, u.name AS customer_name
      FROM payments p JOIN merchants m ON m.id = p.merchant_id JOIN users u ON u.id = p.user_id ${st ? 'WHERE p.status = ?' : ''} ORDER BY p.id DESC LIMIT 200`).all(...(st ? [st] : [])) };
  });

  // Semua listing (untuk moderasi / keamanan pangan)
  r.get('/api/admin/boxes', requireAuth('admin'), () => ({
    boxes: db.prepare(`SELECT b.id, b.kind, b.title, b.price, b.stock, b.halal_status, b.allergens, b.active, b.disabled_reason, b.pickup_start, b.pickup_end, m.verified AS shop_verified, m.id AS merchant_id, m.shop_name
      FROM boxes b JOIN merchants m ON m.id = b.merchant_id ORDER BY b.id DESC LIMIT 200`).all(),
  }));

  // Nonaktifkan listing WAJIB menyertakan alasan; alasan dikirim ke merchant lewat Chat admin.
  r.post('/api/admin/boxes/:id/active', requireAuth('admin'), (ctx) => {
    const box = db.prepare('SELECT b.id, b.title, m.user_id FROM boxes b JOIN merchants m ON m.id = b.merchant_id WHERE b.id = ?').get(ctx.params.id);
    if (!box) throw notFound('Listing tidak ditemukan.');
    if (ctx.body.active === false) {
      const reason = String(ctx.body.reason || '').trim();
      if (reason.length < 10) throw bad('Alasan penonaktifan wajib diisi (minimal 10 karakter) agar merchant tahu apa yang harus diperbaiki.');
      if (reason.length > 500) throw bad('Alasan maksimal 500 karakter.');
      const now = new Date().toISOString();
      db.transaction(() => {
        db.prepare('UPDATE boxes SET active = 0, disabled_reason = ?, disabled_at = ? WHERE id = ?').run(reason, now, box.id);
        const t = Number(db.prepare('INSERT INTO tickets (user_id, subject, category, unread_admin, unread_user) VALUES (?,?,?,0,1)').run(box.user_id, `Listing dinonaktifkan: ${box.title}`.slice(0, 120), 'listing').lastInsertRowid);
        db.prepare("INSERT INTO ticket_messages (ticket_id, sender_role, sender_id, body) VALUES (?, 'admin', ?, ?)")
          .run(t, ctx.user.id, `Listing "${box.title}" dinonaktifkan oleh admin.\n\nAlasan: ${reason}\n\nBalas pesan ini setelah kamu memperbaikinya agar admin bisa mengaktifkan kembali.`);
      });
    } else {
      db.prepare('UPDATE boxes SET active = 1, disabled_reason = NULL, disabled_at = NULL WHERE id = ?').run(box.id);
    }
    return { ok: true };
  });
};
