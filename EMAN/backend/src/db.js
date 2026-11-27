// Database SQLite bawaan Node (node:sqlite) - tidak perlu install apa-apa
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');

const file = config.dbFile === ':memory:' ? ':memory:' : config.dbFile;
if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });

const db = new DatabaseSync(file);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// Migrasi dev: skema pesanan lama (sistem reservasi/hold) dibuang karena model bayar-di-awal berbeda
const oldOrders = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='orders'").get();
if (oldOrders && oldOrders.sql.includes("'reserved'")) db.exec('DROP TABLE orders');

// Migrasi: skema orders lama hanya mengizinkan status paid/picked_up/no_show. Bangun ulang tabel (data dipertahankan)
{
  const o = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='orders'").get();
  if (o && !o.sql.includes("'pending'")) {
    const cols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
    db.exec('PRAGMA foreign_keys = OFF');
    try {
      db.exec('BEGIN');
      db.exec(`CREATE TABLE orders_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id),
        box_id INTEGER NOT NULL REFERENCES boxes(id),
        qty INTEGER NOT NULL,
        subtotal INTEGER NOT NULL,
        discount INTEGER NOT NULL DEFAULT 0,
        total INTEGER NOT NULL,
        voucher_code TEXT,
        pay_method TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending','paid','picked_up','no_show','expired')),
        payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending','paid','forfeited','expired')),
        pickup_code TEXT NOT NULL,
        qr_token TEXT NOT NULL UNIQUE,
        late_notice INTEGER NOT NULL DEFAULT 0,
        picked_up_at TEXT,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      )`);
      const keep = cols.filter((c) => ['id','user_id','box_id','qty','subtotal','discount','total','voucher_code','pay_method','status','payment_status','pickup_code','qr_token','late_notice','picked_up_at','created_at'].includes(c)).join(', ');
      db.exec(`INSERT INTO orders_new (${keep}) SELECT ${keep} FROM orders`);
      db.exec('DROP TABLE orders');
      db.exec('ALTER TABLE orders_new RENAME TO orders');
      db.exec('CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_orders_box ON orders(box_id)');
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; } finally { db.exec('PRAGMA foreign_keys = ON'); }
  }
}

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer','merchant','admin')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS merchants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  shop_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('bakery','jajanan_pasar','lainnya')),
  address TEXT NOT NULL,
  phone TEXT,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS boxes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  merchant_id INTEGER NOT NULL REFERENCES merchants(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,          -- harga jual (Rupiah)
  original_value INTEGER NOT NULL, -- perkiraan nilai asli isi box
  stock INTEGER NOT NULL,
  pickup_start TEXT NOT NULL,      -- ISO 8601
  pickup_end TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS vouchers (
  code TEXT PRIMARY KEY,
  amount INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  box_id INTEGER NOT NULL REFERENCES boxes(id),
  qty INTEGER NOT NULL,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  voucher_code TEXT,
  pay_method TEXT NOT NULL,
  -- pending (menunggu pembayaran) -> paid (LUNAS, siap diambil) -> picked_up | no_show ; pending -> expired
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending','paid','picked_up','no_show','expired')),
  -- paid (dibayar di awal) -> forfeited (hangus saat no-show, tidak dikembalikan)
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending','paid','forfeited','expired')),
  pickup_code TEXT NOT NULL,       -- kode 6 digit (cadangan QR)
  qr_token TEXT NOT NULL UNIQUE,   -- isi QR
  late_notice INTEGER NOT NULL DEFAULT 0,
  picked_up_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_box ON orders(box_id);
CREATE INDEX IF NOT EXISTS idx_boxes_merchant ON boxes(merchant_id);

INSERT OR IGNORE INTO vouchers (code, amount) VALUES ('EMAN5', 5000);

-- Penggantian email: kode verifikasi + alasan
CREATE TABLE IF NOT EXISTS email_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  old_email TEXT NOT NULL,
  new_email TEXT NOT NULL,
  reason TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Dokumen tambahan yang diminta admin saat verifikasi merchant
CREATE TABLE IF NOT EXISTS merchant_docs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  merchant_id INTEGER NOT NULL REFERENCES merchants(id),
  label TEXT NOT NULL,
  path TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Toko favorit customer
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER NOT NULL REFERENCES users(id),
  merchant_id INTEGER NOT NULL REFERENCES merchants(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, merchant_id)
);

-- Chat / aduan merchant <-> admin
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'lainnya',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  unread_admin INTEGER NOT NULL DEFAULT 1,
  unread_user INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS ticket_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  sender_role TEXT NOT NULL,
  sender_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_msg_ticket ON ticket_messages(ticket_id);
`);

// Migrasi ringan: tambah kolom baru jika belum ada (data lama tetap aman)
function addColumns(table, cols) {
  const have = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
  for (const [name, def] of Object.entries(cols)) if (!have.has(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${def}`);
}
addColumns('merchants', {
  open_hours: 'TEXT',                       // JSON {senin:{open,close},...} jam buka per hari
  review_status: "TEXT NOT NULL DEFAULT 'pending'", // pending | rejected | needs_docs (approved = verified=1)
  review_note: 'TEXT', review_docs: 'TEXT', reviewed_at: 'TEXT',
  city: 'TEXT', whatsapp: 'TEXT',
  halal_status: 'TEXT', halal_cert_no: 'TEXT',
  open_days: 'TEXT', open_time: 'TEXT', close_time: 'TEXT',
  business_license: 'TEXT', maps_url: 'TEXT', social_url: 'TEXT', storefront_photo_url: 'TEXT',
  bank_name: 'TEXT', bank_account_name: 'TEXT', bank_account_number: 'TEXT',
  onboarded: 'INTEGER NOT NULL DEFAULT 0', onboarded_at: 'TEXT',
});
addColumns('boxes', {
  expires_at: 'TEXT',                       // batas aman dikonsumsi / kedaluwarsa (wajib untuk listing baru)
  disabled_reason: 'TEXT',                  // alasan admin menonaktifkan listing (null = tidak dinonaktifkan admin)
  disabled_at: 'TEXT',
  kind: "TEXT NOT NULL DEFAULT 'surprise'", // surprise = blind box / surprise bag, fixed = produk dengan isi pasti
  possible_items: 'TEXT',                   // surprise: daftar kemungkinan isi
  items_json: 'TEXT',                       // fixed: [{name, qty, normal_price}]
  halal_status: 'TEXT',
  allergens: 'TEXT',                        // JSON array
  allergen_note: 'TEXT',
});

// Status halal disederhanakan menjadi dua: halal / non_halal
db.exec("UPDATE merchants SET halal_status='halal' WHERE halal_status IN ('halal_certified','halal_no_cert')");
db.exec("UPDATE boxes SET halal_status='halal' WHERE halal_status IN ('halal_certified','halal_no_cert')");

// Helper transaksi: kalau ada error, semua perubahan dibatalkan
db.transaction = (fn) => {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
};

addColumns('users', { deleted_at: 'TEXT', pref_categories: 'TEXT' });   // pref_categories: JSON array kategori favorit
addColumns('tickets', { order_ref: 'TEXT' });                           // komplain customer: rujukan pesanan/toko (opsional)
// ---- Pembayaran (Xendit), keranjang/grup pesanan, notifikasi, ulasan, lokasi ----
addColumns('orders', { group_id: 'TEXT', paid_at: 'TEXT' });
db.exec("UPDATE orders SET group_id = 'G' || id WHERE group_id IS NULL");
db.exec("UPDATE orders SET paid_at = created_at WHERE paid_at IS NULL AND status IN ('paid','picked_up','no_show')");
db.exec('CREATE INDEX IF NOT EXISTS idx_orders_group ON orders(group_id)');
db.exec(`
-- Satu pembayaran per checkout (keranjang). Satu checkout = 1 toko, 1+ pesanan (orders.group_id).
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  merchant_id INTEGER NOT NULL REFERENCES merchants(id),
  provider TEXT NOT NULL,                      -- xendit | sim (simulasi dev) | free (total Rp0)
  external_id TEXT NOT NULL UNIQUE,            -- dikirim ke Xendit sebagai external_id
  invoice_id TEXT,
  invoice_url TEXT,
  amount INTEGER NOT NULL,
  pay_method TEXT,                             -- pilihan di Eman: qris | transfer | card
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','expired','cancelled','paid_late')),
  paid_method TEXT,                            -- metode/saluran sebenarnya dari Xendit
  paid_amount INTEGER,
  paid_at TEXT,
  expires_at TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS webhook_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL,
  event_key TEXT NOT NULL UNIQUE,
  payload TEXT,
  result TEXT,
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  params TEXT,
  link TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (user_id, kind, ref)
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, id);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  merchant_id INTEGER NOT NULL REFERENCES merchants(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_reviews_merchant ON reviews(merchant_id);
`);
addColumns('users', { remind_pickup: 'INTEGER NOT NULL DEFAULT 1', loc_label: 'TEXT', loc_city: 'TEXT', loc_address: 'TEXT', loc_lat: 'REAL', loc_lng: 'REAL' });
addColumns('merchants', { lat: 'REAL', lng: 'REAL' });

// Alasan penghapusan akun (tanpa data pribadi) untuk bahan perbaikan Eman
db.exec(`CREATE TABLE IF NOT EXISTS account_deletions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,
  reason TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
)`);

module.exports = db;
