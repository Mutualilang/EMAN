const crypto = require('node:crypto');
const db = require('../db');
const { hashPassword, verifyPassword, signToken, requireAuth } = require('../lib/auth');
const { bad, conflict, unauthorized, isEmail, str } = require('../lib/http');
const { sweepNoShows, strikesOf, STRIKE_LIMIT } = require('../lib/orders');
const FOOD_CATS = ['bakery', 'jajanan_pasar', 'lainnya'];

module.exports = (r) => {
  // Daftar sebagai customer atau merchant
  r.post('/api/auth/register', (ctx) => {
    const b = ctx.body;
    const name = str(b.name, 'Nama', { max: 80 });
    const email = String(b.email || '').trim().toLowerCase();
    if (!isEmail(email)) throw bad('Email tidak valid.');
    if (typeof b.password !== 'string' || b.password.length < 8) throw bad('Kata sandi minimal 8 karakter.');
    if (b.password_confirm !== b.password) throw bad('Konfirmasi kata sandi tidak sama.');
    const role = b.role === 'merchant' ? 'merchant' : 'customer';
    // Merchant cukup isi nama usaha di sini. Data lengkap (alamat, izin usaha, dll) diisi di halaman Profil toko.
    const shopName = role === 'merchant' ? str(b.shop_name, 'Nama usaha', { max: 100 }) : null;

    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw conflict('Email sudah terdaftar.');

    const userId = db.transaction(() => {
      const res = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)')
        .run(name, email, hashPassword(b.password), role);
      const id = Number(res.lastInsertRowid);
      if (shopName) db.prepare("INSERT INTO merchants (user_id, shop_name, category, address) VALUES (?,?,'lainnya','')").run(id, shopName);
      return id;
    });

    ctx.status = 201;
    return { token: signToken(userId), user: { id: userId, name, email, role } };
  });

  r.post('/api/auth/login', (ctx) => {
    const email = String(ctx.body.email || '').trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(String(ctx.body.password || ''), user.password_hash)) {
      throw unauthorized('Email atau kata sandi salah.');
    }
    return {
      token: signToken(user.id),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  });

  r.get('/api/auth/me', requireAuth(), (ctx) => {
    const merchant = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(ctx.user.id);
    if (merchant) merchant.open_days = merchant.open_days ? JSON.parse(merchant.open_days) : [];
    if (merchant) merchant.open_hours = merchant.open_hours ? JSON.parse(merchant.open_hours) : {};
    const ex = db.prepare('SELECT remind_pickup, pref_categories, loc_label, loc_city, loc_address, loc_lat, loc_lng FROM users WHERE id = ?').get(ctx.user.id);
    let prefs = []; try { prefs = ex.pref_categories ? JSON.parse(ex.pref_categories) : []; } catch { prefs = []; }
    let strikes = 0; if (ctx.user.role === 'customer') { sweepNoShows(); strikes = strikesOf(ctx.user.id); }
    return { user: { ...ctx.user, remind_pickup: ex.remind_pickup ? 1 : 0, pref_categories: prefs, strikes, strike_limit: STRIKE_LIMIT, location: ex.loc_label || ex.loc_city || ex.loc_lat != null
      ? { label: ex.loc_label, city: ex.loc_city, address: ex.loc_address, lat: ex.loc_lat, lng: ex.loc_lng } : null }, merchant: merchant || null };
  });

  // Ubah profil akun (nama, email, kata sandi). Ganti email / kata sandi wajib menyertakan kata sandi saat ini.
  // Hapus akun + data pribadi. Alasan disimpan tanpa identitas untuk perbaikan Eman.
  const REASONS = ['jarang_dipakai', 'tidak_ada_listing', 'harga_kurang', 'pindah_layanan', 'sulit_dipakai', 'masalah_pesanan', 'privasi', 'toko_tutup', 'lainnya'];
  r.post('/api/auth/delete-account', requireAuth('customer', 'merchant'), (ctx) => {
    const b = ctx.body;
    const reason = String(b.reason || '');
    if (!REASONS.includes(reason)) throw bad('Pilih alasan penghapusan akun.');
    const detail = String(b.detail || '').trim().slice(0, 500);
    if (reason === 'lainnya' && detail.length < 5) throw bad('Ceritakan sedikit alasanmu.');
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(ctx.user.id);
    if (!verifyPassword(String(b.password || ''), u.password_hash)) throw bad('Kata sandi salah.');
    const nowIso = new Date().toISOString();
    const open = u.role === 'customer'
      ? db.prepare("SELECT COUNT(*) n FROM orders o JOIN boxes b ON b.id = o.box_id WHERE o.user_id = ? AND o.status IN ('paid','pending') AND b.pickup_end > ?").get(u.id, nowIso).n
      : db.prepare("SELECT COUNT(*) n FROM orders o JOIN boxes b ON b.id = o.box_id JOIN merchants m ON m.id = b.merchant_id WHERE m.user_id = ? AND o.status = 'paid' AND b.pickup_end > ?").get(u.id, nowIso).n;
    if (open) throw conflict(u.role === 'customer'
      ? 'Kamu masih punya pesanan yang belum diambil. Akun bisa dihapus setelah jendela pickup berakhir atau pesanan diambil.'
      : 'Masih ada pesanan pembeli yang belum diambil. Layani dulu atau tunggu jendela pickup berakhir, lalu hapus akun.');
    db.transaction(() => {
      db.prepare('INSERT INTO account_deletions (role, reason, detail) VALUES (?,?,?)').run(u.role, reason, detail || null);
      db.prepare('DELETE FROM favorites WHERE user_id = ?').run(u.id);
      db.prepare('DELETE FROM email_changes WHERE user_id = ?').run(u.id);
      db.prepare('DELETE FROM ticket_messages WHERE ticket_id IN (SELECT id FROM tickets WHERE user_id = ?)').run(u.id);
      db.prepare('DELETE FROM tickets WHERE user_id = ?').run(u.id);
      if (u.role === 'merchant') {
        const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(u.id);
        if (m) {
          db.prepare('DELETE FROM favorites WHERE merchant_id = ?').run(m.id);
          db.prepare('DELETE FROM merchant_docs WHERE merchant_id = ?').run(m.id);
          db.prepare('UPDATE boxes SET active = 0 WHERE merchant_id = ?').run(m.id);
          db.prepare(`UPDATE merchants SET shop_name = 'Toko dihapus', address = '', phone = NULL, whatsapp = NULL, verified = 0, onboarded = 0,
            halal_cert_no = NULL, business_license = NULL, maps_url = NULL, social_url = NULL, storefront_photo_url = NULL,
            bank_name = NULL, bank_account_name = NULL, bank_account_number = NULL, open_hours = NULL, review_note = NULL, review_docs = NULL WHERE id = ?`).run(m.id);
        }
      }
      db.prepare("UPDATE users SET name = 'Akun dihapus', email = ?, password_hash = ?, deleted_at = ? WHERE id = ?")
        .run(`deleted-${u.id}@eman.invalid`, hashPassword(crypto.randomBytes(24).toString('hex')), nowIso, u.id);
    });
    return { ok: true };
  });

  r.put('/api/auth/profile', requireAuth(), (ctx) => {
    const b = ctx.body;
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(ctx.user.id);
    const name = b.name === undefined ? u.name : str(b.name, 'Nama', { max: 80 });
    const email = u.email; // email hanya bisa diganti lewat /api/auth/email-change (dengan alasan + kode verifikasi)
    if (b.email !== undefined && String(b.email).trim().toLowerCase() !== u.email) throw bad('Email tidak bisa diganti di sini. Gunakan tombol "Ganti email".');
    const newPass = typeof b.new_password === 'string' ? b.new_password : '';
    if (newPass && !verifyPassword(String(b.current_password || ''), u.password_hash)) throw unauthorized('Kata sandi saat ini salah.');
    if (newPass) {
      if (newPass.length < 8) throw bad('Kata sandi baru minimal 8 karakter.');
      if (b.new_password_confirm !== newPass) throw bad('Konfirmasi kata sandi baru tidak sama.');
    }
    db.prepare('UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?').run(name, email, newPass ? hashPassword(newPass) : u.password_hash, u.id);
    if (b.remind_pickup !== undefined) db.prepare('UPDATE users SET remind_pickup = ? WHERE id = ?').run(b.remind_pickup ? 1 : 0, u.id);
    return { user: { id: u.id, name, email, role: u.role }, message: 'Profil disimpan.' };
  });

  // Preferensi customer: jenis makanan favorit (dipakai untuk mengurutkan halaman Jelajahi)
  r.put('/api/auth/preferences', requireAuth('customer'), (ctx) => {
    const raw = Array.isArray(ctx.body.categories) ? ctx.body.categories : [];
    const cats = [...new Set(raw.filter((c) => FOOD_CATS.includes(c)))];
    db.prepare('UPDATE users SET pref_categories = ? WHERE id = ?').run(JSON.stringify(cats), ctx.user.id);
    return { pref_categories: cats };
  });

  // Lokasi customer (untuk menampilkan makanan di sekitar). Boleh dikosongkan.
  r.put('/api/auth/location', requireAuth('customer'), (ctx) => {
    const b = ctx.body;
    if (b.clear) { db.prepare('UPDATE users SET loc_label=NULL, loc_city=NULL, loc_address=NULL, loc_lat=NULL, loc_lng=NULL WHERE id=?').run(ctx.user.id); return { location: null }; }
    const num = (v, lo, hi, n) => { if (v === undefined || v === null || v === '') return null; const x = Number(v); if (!Number.isFinite(x) || x < lo || x > hi) throw bad(n + ' tidak valid.'); return x; };
    const lat = num(b.lat, -90, 90, 'Lintang'), lng = num(b.lng, -180, 180, 'Bujur');
    if ((lat === null) !== (lng === null)) throw bad('Koordinat tidak lengkap.');
    const label = String(b.label || '').trim().slice(0, 120) || null;
    const city = String(b.city || '').trim().slice(0, 80) || null;
    const address = String(b.address || '').trim().slice(0, 250) || null;
    if (!label && !city && !address && lat === null) throw bad('Isi alamat atau pilih lokasi.');
    db.prepare('UPDATE users SET loc_label=?, loc_city=?, loc_address=?, loc_lat=?, loc_lng=? WHERE id=?').run(label || address || city, city, address, lat, lng, ctx.user.id);
    return { location: { label: label || address || city, city, address, lat, lng } };
  });

  // Ganti email, langkah 1: email baru + alasan + kata sandi. Kode 6 digit dikirim ke email BARU.
  // Belum ada layanan email: kode dicetak di terminal server (mode pengembangan).
  const hashCode = (code) => crypto.createHash('sha256').update(`eman:${code}`).digest('hex');
  r.post('/api/auth/email-change', requireAuth(), (ctx) => {
    const b = ctx.body;
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(ctx.user.id);
    const nu = String(b.new_email || '').trim().toLowerCase();
    if (!isEmail(nu)) throw bad('Email baru tidak valid.');
    if (nu === u.email) throw bad('Email baru sama dengan email saat ini.');
    const reason = str(b.reason, 'Alasan mengganti email', { min: 5, max: 300 });
    if (!verifyPassword(String(b.current_password || ''), u.password_hash)) throw unauthorized('Kata sandi saat ini salah.');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(nu)) throw conflict('Email itu sudah dipakai akun lain.');
    const recent = db.prepare("SELECT COUNT(*) n FROM email_changes WHERE user_id = ? AND created_at > ?").get(u.id, new Date(Date.now() - 3600e3).toISOString()).n;
    if (recent >= 5) throw bad('Terlalu banyak permintaan. Coba lagi satu jam lagi.');
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    db.prepare('INSERT INTO email_changes (user_id, old_email, new_email, reason, code_hash, expires_at) VALUES (?,?,?,?,?,?)')
      .run(u.id, u.email, nu, reason, hashCode(code), new Date(Date.now() + 600e3).toISOString());
    console.log(`\n[EMAIL] Kode verifikasi ganti email untuk ${nu}: ${code} (berlaku 10 menit)\n`);
    return { ok: true, expires_in: 600, message: `Kode 6 digit dikirim ke ${nu}.` };
  });

  // Langkah 2: masukkan kode. Maksimal 5 kali salah.
  r.post('/api/auth/email-change/confirm', requireAuth(), (ctx) => {
    const code = String(ctx.body.code || '').trim();
    const row = db.prepare('SELECT * FROM email_changes WHERE user_id = ? AND verified_at IS NULL ORDER BY id DESC LIMIT 1').get(ctx.user.id);
    if (!row || row.expires_at < new Date().toISOString()) throw bad('Kode kedaluwarsa atau belum diminta. Minta kode baru.');
    if (row.attempts >= 5) throw bad('Terlalu banyak salah. Minta kode baru.');
    if (hashCode(code) !== row.code_hash) {
      db.prepare('UPDATE email_changes SET attempts = attempts + 1 WHERE id = ?').run(row.id);
      throw bad('Kode salah.');
    }
    if (db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(row.new_email, row.user_id)) throw conflict('Email itu sudah dipakai akun lain.');
    db.transaction(() => {
      db.prepare('UPDATE users SET email = ? WHERE id = ?').run(row.new_email, row.user_id);
      db.prepare('UPDATE email_changes SET verified_at = ? WHERE id = ?').run(new Date().toISOString(), row.id);
    });
    const u = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(row.user_id);
    return { user: u, message: 'Email berhasil diganti.' };
  });
};
