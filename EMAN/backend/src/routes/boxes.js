const db = require('../db');
const { requireAuth } = require('../lib/auth');
const { bad, forbidden, notFound, str, int } = require('../lib/http');
const { HALAL, ALLERGENS } = require('../lib/catalog');

const BOX_SELECT = `
  SELECT b.id, b.kind, b.title, b.description, b.possible_items, b.items_json, b.halal_status, b.allergens, b.allergen_note,
         b.price, b.original_value, b.stock, b.pickup_start, b.pickup_end, b.active, b.disabled_reason, b.expires_at,
         m.id AS merchant_id, m.shop_name, m.category, m.address, m.city, m.halal_status AS shop_halal, m.verified AS shop_verified,
         m.lat AS shop_lat, m.lng AS shop_lng,
         (SELECT ROUND(AVG(rating),2) FROM reviews rv WHERE rv.merchant_id = m.id) AS shop_rating,
         (SELECT COUNT(*) FROM reviews rv WHERE rv.merchant_id = m.id) AS shop_reviews
  FROM boxes b JOIN merchants m ON m.id = b.merchant_id
`;

function haversine(la1, lo1, la2, lo2) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
const json = (s, fb) => { try { return s ? JSON.parse(s) : fb; } catch { return fb; } };
// Status ketersediaan: listing SELALU ditampilkan, tetapi hanya 'available' yang bisa dibeli.
const statusOf = (b) => (!b.shop_verified ? 'verifying' : b.pickup_end <= new Date().toISOString() ? 'ended' : b.stock <= 0 ? 'sold_out' : 'available');
const shape = ({ items_json, allergens, shop_verified, ...b }) => ({ ...b, shop_verified, status: statusOf({ ...b, shop_verified }), items: json(items_json, []), allergens: json(allergens, []) });

function toIso(v, name) {
  const d = new Date(v);
  if (typeof v !== 'string' || isNaN(d)) throw bad(`${name} tidak valid (pakai format ISO, mis. 2026-11-01T17:00:00+07:00).`);
  return d.toISOString();
}

// Validasi isi listing. Surprise Bag WAJIB menyebut kemungkinan isi; Produk WAJIB menyebut item + harga normal.
function parseListing(body) {
  const kind = body.kind === 'fixed' ? 'fixed' : 'surprise';
  const out = { kind };
  out.title = str(body.title, 'Judul', { max: 100 });
  out.description = typeof body.description === 'string' ? body.description.trim().slice(0, 500) : '';
  out.price = int(body.price, 'Harga Eman', { min: 1000 });
  out.stock = int(body.stock, 'Jumlah stok', { min: 1, max: 1000 });
  out.pickup_start = toIso(body.pickup_start, 'Jam mulai pickup');
  out.pickup_end = toIso(body.pickup_end, 'Jam akhir pickup');
  if (out.pickup_end <= out.pickup_start) throw bad('Jam akhir pickup harus setelah jam mulai.');
  if (out.pickup_end <= new Date().toISOString()) throw bad('Jam akhir pickup sudah lewat. Pilih waktu yang masih akan datang.');
  if (!body.expires_at) throw bad('Batas aman dikonsumsi (kedaluwarsa) wajib diisi agar pembeli tahu sampai kapan makanan bisa disimpan.');
  out.expires_at = toIso(body.expires_at, 'Batas aman dikonsumsi');
  if (out.expires_at <= out.pickup_end) throw bad('Batas aman dikonsumsi harus setelah jam akhir pickup.');

  if (!HALAL.includes(body.halal_status)) throw bad('Status halal wajib dipilih.');
  out.halal_status = body.halal_status;

  const al = Array.isArray(body.allergens) ? [...new Set(body.allergens)] : [];
  if (!al.length || al.some((a) => !ALLERGENS.includes(a))) throw bad('Pilih kemungkinan alergen, atau "tidak ada alergen".');
  if (al.includes('tidak_ada') && al.length > 1) throw bad('"Tidak ada alergen" tidak bisa dipilih bersama alergen lain.');
  out.allergens = JSON.stringify(al);
  out.allergen_note = typeof body.allergen_note === 'string' ? body.allergen_note.trim().slice(0, 300) : '';

  if (kind === 'surprise') {
    const possible = typeof body.possible_items === 'string' ? body.possible_items.trim() : '';
    const list = possible.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    const vague = /^\s*(aneka|berbagai|beragam|macam-macam|campur)/i.test(possible) || /sisa hari ini/i.test(possible);
    if (!list.length || vague) throw bad('Sebutkan jenis makanan yang mungkin didapat, dipisah koma jika lebih dari satu. Contoh: donat gula, roti tawar, croissant. Tulisan umum seperti "aneka roti sisa hari ini" tidak diterima.');
    out.possible_items = list.join(', ').slice(0, 500);
    out.original_value = int(body.original_value, 'Estimasi nilai asli', { min: 1000 });
    out.items_json = null;
  } else {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 15) throw bad('Isi 1-15 item produk beserta jumlah dan harga normalnya.');
    const clean = items.map((it, i) => ({
      name: str(it.name, `Nama item ${i + 1}`, { max: 80 }),
      qty: int(it.qty, `Jumlah item ${i + 1}`, { min: 1, max: 100 }),
      normal_price: int(it.normal_price, `Harga normal item ${i + 1}`, { min: 500 }),
    }));
    out.items_json = JSON.stringify(clean);
    out.original_value = clean.reduce((t, it) => t + it.qty * it.normal_price, 0);
    out.possible_items = null;
  }
  if (out.original_value < out.price) throw bad('Harga Eman tidak boleh lebih besar dari harga normal.');
  return out;
}

function myReadyMerchant(ctx) {
  const m = db.prepare('SELECT * FROM merchants WHERE user_id = ?').get(ctx.user.id);
  if (!m) throw forbidden('Profil merchant tidak ditemukan.');
  if (!m.onboarded) throw forbidden('Lengkapi data toko dulu di tab "Profil toko".');
  if (!m.verified) throw forbidden('Merchant belum diverifikasi admin.');
  return m;
}

const HIDE_AFTER_MS = 3600e3; // listing yang waktu penjualannya habis tetap tampil 1 jam, lalu hilang dari halaman publik
const hideBefore = () => new Date(Date.now() - HIDE_AFTER_MS).toISOString();

module.exports = (r) => {
  // PUBLIK: boleh dilihat tanpa login. ?kind=surprise|fixed
  r.get('/api/boxes', (ctx) => {
    // Semua listing aktif dari semua toko selalu ditampilkan. Yang sudah habis / pickup-nya lewat / tokonya sedang
    // ditinjau tetap tampil dengan status masing-masing, tetapi tidak bisa dibeli.
    const where = ['b.active = 1', 'm.onboarded = 1', 'b.pickup_end > ?'];
    const args = [hideBefore()];
    if (ctx.query.category) { where.push('m.category = ?'); args.push(ctx.query.category); }
    const pmin = Number(ctx.query.min_price), pmax = Number(ctx.query.max_price);
    if (ctx.query.min_price !== undefined && ctx.query.min_price !== '' && Number.isFinite(pmin) && pmin > 0) { where.push('b.price >= ?'); args.push(pmin); }
    if (ctx.query.max_price !== undefined && ctx.query.max_price !== '' && Number.isFinite(pmax) && pmax > 0) { where.push('b.price <= ?'); args.push(pmax); }
    if (ctx.query.kind === 'surprise' || ctx.query.kind === 'fixed') { where.push('b.kind = ?'); args.push(ctx.query.kind); }
    if (ctx.query.q) {
      where.push('(b.title LIKE ? OR m.shop_name LIKE ? OR m.city LIKE ? OR m.address LIKE ?)');
      const like = `%${String(ctx.query.q).slice(0, 80)}%`; args.push(like, like, like, like);
    }
    let list = db.prepare(`${BOX_SELECT} WHERE ${where.join(' AND ')} ORDER BY b.pickup_end ASC`).all(...args).map(shape);
    // Lokasi: jarak (km) dari titik pencarian; ?radius=km menyaring; ?city= untuk toko tanpa koordinat
    const lat = ctx.query.lat !== undefined && ctx.query.lat !== '' ? Number(ctx.query.lat) : NaN;
    const lng = ctx.query.lng !== undefined && ctx.query.lng !== '' ? Number(ctx.query.lng) : NaN;
    const hasPoint = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
    const city = String(ctx.query.city || '').trim().toLowerCase();
    const radius = Number(ctx.query.radius);
    if (hasPoint) {
      list = list.map((b) => ({ ...b, distance_km: b.shop_lat != null && b.shop_lng != null ? Math.round(haversine(lat, lng, b.shop_lat, b.shop_lng) * 10) / 10 : null }));
      if (Number.isFinite(radius) && radius > 0) list = list.filter((b) => (b.distance_km !== null ? b.distance_km <= radius : !!city && String(b.city || '').toLowerCase().includes(city)));
    }
    const dist = (b) => (b.distance_km == null ? Infinity : b.distance_km);
    const live = list.filter((b) => b.status === 'available');
    if (hasPoint) live.sort((a, b) => dist(a) - dist(b) || (a.pickup_end < b.pickup_end ? -1 : 1));
    const rest = list.filter((b) => b.status !== 'available').sort((a, b) => (a.pickup_end < b.pickup_end ? 1 : -1));
    return { boxes: [...live, ...rest] };
  });

  r.get('/api/boxes/:id', (ctx) => {
    const box = db.prepare(`${BOX_SELECT} WHERE b.id = ?`).get(ctx.params.id);
    if (!box || box.pickup_end <= hideBefore()) throw notFound('Listing tidak ditemukan.');
    const { disabled_reason, ...pub } = shape(box);
    return { box: pub };
  });

  // MERCHANT
  r.get('/api/merchant/boxes', requireAuth('merchant'), (ctx) => {
    const m = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(ctx.user.id);
    return { boxes: db.prepare(`${BOX_SELECT} WHERE b.merchant_id = ? ORDER BY b.id DESC`).all(m.id).map(shape) };
  });

  r.post('/api/boxes', requireAuth('merchant'), (ctx) => {
    const m = myReadyMerchant(ctx);
    if (ctx.body.agree_rules !== true) throw bad('Baca dan setujui syarat dan ketentuan listing sebelum menerbitkan.');
    const b = parseListing(ctx.body);
    const res = db.prepare(`INSERT INTO boxes (merchant_id, kind, title, description, possible_items, items_json, halal_status, allergens, allergen_note,
        price, original_value, stock, pickup_start, pickup_end, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(m.id, b.kind, b.title, b.description, b.possible_items, b.items_json, b.halal_status, b.allergens, b.allergen_note,
        b.price, b.original_value, b.stock, b.pickup_start, b.pickup_end, b.expires_at);
    ctx.status = 201;
    return { box: shape(db.prepare(`${BOX_SELECT} WHERE b.id = ?`).get(res.lastInsertRowid)) };
  });

  // Ubah stok / aktif-nonaktif (mis. "Tandai habis")
  r.put('/api/boxes/:id', requireAuth('merchant'), (ctx) => {
    const m = myReadyMerchant(ctx);
    const box = db.prepare('SELECT * FROM boxes WHERE id = ? AND merchant_id = ?').get(ctx.params.id, m.id);
    if (!box) throw notFound('Listing tidak ditemukan.');
    if (ctx.body.full === true) { // ubah seluruh isi listing (jenis tidak bisa diganti)
      if (box.disabled_reason) throw forbidden('Listing ini dinonaktifkan admin. Perbaiki sesuai alasannya lalu hubungi admin lewat Chat admin.');
      const cur = { kind: box.kind, title: box.title, description: box.description, price: box.price, stock: box.stock, pickup_start: box.pickup_start, pickup_end: box.pickup_end,
        expires_at: box.expires_at, halal_status: box.halal_status, allergens: JSON.parse(box.allergens || '[]'), allergen_note: box.allergen_note,
        possible_items: box.possible_items, original_value: box.original_value, items: box.items_json ? JSON.parse(box.items_json) : [] };
      const u = parseListing({ ...cur, ...ctx.body, kind: box.kind });
      db.prepare(`UPDATE boxes SET title=?, description=?, possible_items=?, items_json=?, halal_status=?, allergens=?, allergen_note=?, price=?, original_value=?,
        stock=?, pickup_start=?, pickup_end=?, expires_at=? WHERE id=?`).run(u.title, u.description, u.possible_items, u.items_json, u.halal_status, u.allergens, u.allergen_note,
        u.price, u.original_value, u.stock, u.pickup_start, u.pickup_end, u.expires_at, box.id);
      return { box: shape(db.prepare(`${BOX_SELECT} WHERE b.id = ?`).get(box.id)) };
    }
    const stock = ctx.body.stock !== undefined ? int(ctx.body.stock, 'Stok', { max: 1000 }) : box.stock;
    if (box.disabled_reason && ctx.body.active) throw forbidden('Listing ini dinonaktifkan admin. Perbaiki sesuai alasannya lalu hubungi admin lewat Chat admin.');
    const active = ctx.body.active !== undefined ? (ctx.body.active ? 1 : 0) : box.active;
    let { pickup_start: ps, pickup_end: pe } = box;
    if (ctx.body.pickup_start !== undefined || ctx.body.pickup_end !== undefined) {
      ps = toIso(ctx.body.pickup_start, 'Jam mulai pickup'); pe = toIso(ctx.body.pickup_end, 'Jam akhir pickup');
      if (pe <= ps) throw bad('Jam akhir pickup harus setelah jam mulai.');
      if (pe <= new Date().toISOString()) throw bad('Jam akhir pickup sudah lewat. Pilih waktu yang masih akan datang.');
    }
    let ex = box.expires_at;
    if (ctx.body.expires_at !== undefined) ex = toIso(ctx.body.expires_at, 'Batas aman dikonsumsi');
    if (ex && ex <= pe) throw bad('Batas aman dikonsumsi harus setelah jam akhir pickup.');
    db.prepare('UPDATE boxes SET stock = ?, active = ?, pickup_start = ?, pickup_end = ?, expires_at = ? WHERE id = ?').run(stock, active, ps, pe, ex, box.id);
    return { box: shape(db.prepare(`${BOX_SELECT} WHERE b.id = ?`).get(box.id)) };
  });
};
