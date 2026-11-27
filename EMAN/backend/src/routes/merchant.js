const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const config = require('../config');
const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { bad, str } = require('../lib/http');
const { HALAL, DAYS } = require('../lib/catalog');

const CATEGORIES = ['bakery', 'jajanan_pasar', 'lainnya'];
const url = (v, name) => {
  const s = str(v, name, { max: 300 });
  if (!/^https?:\/\/\S+$/i.test(s)) throw bad(`${name} harus berupa link (diawali http:// atau https://).`);
  return s;
};
const digits = (v, name, min, max) => {
  const s = String(v ?? '').replace(/[\s-]/g, '');
  if (!new RegExp(`^\\d{${min},${max}}$`).test(s)) throw bad(`${name} tidak valid.`);
  return s;
};
const hhmm = (v, name) => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v))) throw bad(`${name} harus berformat JJ:MM.`);
  return v;
};

// Foto diterima sebagai data URL (sudah dikecilkan di browser), diperiksa tanda file aslinya, lalu disimpan ke disk.
const IMG = { jpg: (b) => b[0] === 0xff && b[1] === 0xd8, png: (b) => b.slice(0, 4).toString('hex') === '89504e47', webp: (b) => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' };

module.exports = (r) => {
  const saveImage = (ctx, prefix) => {
    const m = String(ctx.body.image || '').match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) throw bad('File harus berupa foto JPG, PNG, atau WEBP.');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 3_000_000) throw bad('Ukuran foto maksimal 3 MB.');
    const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
    if (!IMG[ext](buf)) throw bad('File bukan foto yang valid.');
    fs.mkdirSync(config.uploadDir, { recursive: true });
    const name = `${prefix}-${ctx.user.id}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(config.uploadDir, name), buf);
    return '/uploads/' + name;
  };
  r.post('/api/merchant/storefront-photo', requireAuth('merchant'), (ctx) => ({ path: saveImage(ctx, 'toko') }));

  // Dokumen tambahan yang diminta admin (foto / scan JPG, PNG, WEBP)
  r.post('/api/merchant/documents', requireAuth('merchant'), (ctx) => {
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    const label = str(ctx.body.label, 'Jenis dokumen', { max: 60 });
    const pth = saveImage(ctx, 'dok');
    db.prepare('INSERT INTO merchant_docs (merchant_id, label, path) VALUES (?,?,?)').run(m.id, label, pth);
    ctx.status = 201;
    return { ok: true, path: pth };
  });
  r.get('/api/merchant/documents', requireAuth('merchant'), (ctx) => {
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    return { documents: db.prepare('SELECT id, label, path, created_at FROM merchant_docs WHERE merchant_id = ? ORDER BY id DESC').all(m.id) };
  });

  // Halaman sebelum listing: merchant wajib melengkapi profil toko & data legalitas.
  // Setelah dikirim, admin memeriksa lalu menyetujui (verified).
  r.put('/api/merchant/profile', requireAuth('merchant'), (ctx) => {
    const b = ctx.body;
    const halal = HALAL.includes(b.halal_status) ? b.halal_status : null;
    const photo = String(b.storefront_photo_url || '');
    if (!/^\/uploads\/[A-Za-z0-9_.-]+$/.test(photo) || !fs.existsSync(path.join(config.uploadDir, path.basename(photo)))) throw bad('Foto tampak depan toko wajib diupload.');
    const ig = String(b.instagram || '').trim().replace(/^@/, '');
    if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) throw bad('Username Instagram tidak valid (huruf, angka, titik, garis bawah).');
    if (!halal) throw bad('Status halal toko wajib dipilih.');
    const days = Array.isArray(b.open_days) ? [...new Set(b.open_days)].filter((d) => DAYS.includes(d)) : [];
    if (!days.length) throw bad('Pilih minimal satu hari buka.');
    if (b.agree_rules !== true) throw bad('Kamu harus menyetujui peraturan merchant Eman.');

    // Jam buka per hari (tabel Senin-Minggu). Hari yang dicentang wajib punya jam buka dan tutup.
    const hours = {};
    for (const d of days) {
      const h = (b.open_hours && b.open_hours[d]) || {};
      hours[d] = { open: hhmm(h.open, `Jam buka hari ${d}`), close: hhmm(h.close, `Jam tutup hari ${d}`) };
      if (hours[d].open === hours[d].close) throw bad(`Jam buka dan tutup hari ${d} tidak boleh sama.`);
    }
    const p = {
      shop_name: str(b.shop_name, 'Nama usaha', { max: 100 }),
      category: CATEGORIES.includes(b.category) ? b.category : 'lainnya',
      address: str(b.address, 'Alamat lengkap', { min: 15, max: 250 }),
      city: str(b.city, 'Kota/kecamatan', { max: 80 }),
      phone: digits(b.phone, 'Nomor telepon', 8, 15),
      whatsapp: b.whatsapp ? digits(b.whatsapp, 'Nomor WhatsApp', 8, 15) : null,
      halal_status: halal,
      halal_cert_no: null,
      open_days: JSON.stringify(days),
      open_time: null, close_time: null,
      open_hours: JSON.stringify(hours),
      business_license: str(b.business_license, 'Nomor izin usaha (NIB)', { min: 8, max: 40 }),
      maps_url: url(b.maps_url, 'Link Google Maps toko'),
      storefront_photo_url: photo,
      social_url: ig || null,
      bank_name: str(b.bank_name, 'Nama bank', { max: 40 }),
      bank_account_name: str(b.bank_account_name, 'Nama pemilik rekening', { max: 80 }),
      bank_account_number: digits(b.bank_account_number, 'Nomor rekening', 6, 20),
    };
    if (halal === 'halal' && b.halal_cert_no) p.halal_cert_no = str(b.halal_cert_no, 'Nomor sertifikat halal', { max: 40 });

    // Toko yang sudah terverifikasi dan mengubah datanya harus diperiksa admin lagi.
    const cur = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(ctx.user.id);
    const keys = ['shop_name', 'category', 'address', 'city', 'phone', 'whatsapp', 'halal_status', 'halal_cert_no', 'open_days', 'open_time', 'close_time',
      'business_license', 'maps_url', 'storefront_photo_url', 'social_url', 'bank_name', 'bank_account_name', 'bank_account_number'];
    keys.push('open_hours');
    p.open_time = hours[days[0]].open; p.close_time = hours[days[0]].close;
    const changed = keys.some((k) => String(cur[k] ?? '') !== String(p[k] ?? ''));
    const reverify = !!cur.verified && changed;
    if (cur.verified && !changed) return { merchant: { ...cur, open_days: days }, reverify: false, message: 'Tidak ada perubahan data.' };
    db.prepare(`UPDATE merchants SET shop_name=?, category=?, address=?, city=?, phone=?, whatsapp=?, halal_status=?, halal_cert_no=?,
        open_days=?, open_time=?, close_time=?, open_hours=?, business_license=?, maps_url=?, storefront_photo_url=?, social_url=?,
        bank_name=?, bank_account_name=?, bank_account_number=?, onboarded=1, onboarded_at=?, review_status='pending', review_note=NULL, review_docs=NULL${reverify ? ', verified=0' : ''} WHERE user_id=?`)
      .run(p.shop_name, p.category, p.address, p.city, p.phone, p.whatsapp, p.halal_status, p.halal_cert_no,
        p.open_days, p.open_time, p.close_time, p.open_hours, p.business_license, p.maps_url, p.storefront_photo_url, p.social_url,
        p.bank_name, p.bank_account_name, p.bank_account_number, new Date().toISOString(), ctx.user.id);
    const merchant = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(ctx.user.id);
    merchant.open_days = days;
    return { merchant, reverify, message: reverify ? 'Perubahan tersimpan. Tokomu diverifikasi ulang oleh admin; sampai disetujui, listing tidak tampil ke pembeli.' : 'Data terkirim. Admin akan memeriksa sebelum kamu bisa membuat listing.' };
  });

  // Koordinat toko (opsional, untuk pencarian terdekat). Tidak memicu verifikasi ulang.
  r.put('/api/merchant/location', requireAuth('merchant'), (ctx) => {
    const lat = Number(ctx.body.lat), lng = Number(ctx.body.lng);
    if (ctx.body.clear) { db.prepare('UPDATE merchants SET lat = NULL, lng = NULL WHERE user_id = ?').run(ctx.user.id); return { ok: true, lat: null, lng: null }; }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw bad('Koordinat tidak valid.');
    db.prepare('UPDATE merchants SET lat = ?, lng = ? WHERE user_id = ?').run(lat, lng, ctx.user.id);
    return { ok: true, lat, lng };
  });
};
