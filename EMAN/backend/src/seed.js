// Isi data contoh: npm run seed (aman dijalankan berulang)
const db = require('./db');
const { hashPassword } = require('./lib/auth');

const add = (name, email, role) => {
  db.prepare('INSERT OR IGNORE INTO users (name,email,password_hash,role) VALUES (?,?,?,?)').run(name, email, hashPassword('password123'), role);
  return db.prepare('SELECT id FROM users WHERE email=?').get(email).id;
};
add('Admin Eman', 'admin@eman.test', 'admin');
add('Pelanggan Contoh', 'customer@eman.test', 'customer');
const owner = add('Bu Sari', 'merchant@eman.test', 'merchant');

db.prepare("INSERT OR IGNORE INTO merchants (user_id, shop_name, category, address) VALUES (?,?,?,?)").run(owner, 'Toko Roti Sari', 'bakery', '');
db.prepare(`UPDATE merchants SET shop_name='Toko Roti Sari', category='bakery', address='Jl. Contoh Raya No. 1, Kelapa Dua', city='Tangerang',
  phone='081234567890', whatsapp='081234567890', halal_status='halal', halal_cert_no='ID-00123456',
  open_days=?, open_time='07:00', close_time='20:00', business_license='1234567890123',
  maps_url='https://maps.google.com/?q=Toko+Roti+Sari', storefront_photo_url='/uploads/seed.jpg', social_url='tokorotisari',
  bank_name='BCA', bank_account_name='Sari Wulandari', bank_account_number='1234567890', onboarded=1, onboarded_at=?, verified=1 WHERE user_id=?`)
  .run(JSON.stringify(['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu']), new Date().toISOString(), owner);
db.prepare('UPDATE merchants SET lat = -6.2297, lng = 106.6149 WHERE user_id = ?').run(owner);
const m = db.prepare('SELECT id FROM merchants WHERE user_id=?').get(owner);

const day = (h) => { const d = new Date(); d.setHours(h, 0, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1); return d.toISOString(); };
const has = (t) => db.prepare('SELECT 1 FROM boxes WHERE merchant_id=? AND title=?').get(m.id, t);
const ins = db.prepare(`INSERT INTO boxes (merchant_id,kind,title,description,possible_items,items_json,halal_status,allergens,allergen_note,price,original_value,stock,pickup_start,pickup_end)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

if (!has('Surprise Bag Roti Sore')) ins.run(m.id, 'surprise', 'Surprise Bag Roti Sore', '', 'donat gula, roti tawar, roti sosis, croissant, roti keju', null, 'halal', JSON.stringify(['gluten', 'telur', 'susu']), 'Diproduksi di dapur yang juga mengolah kacang.', 30000, 90000, 5, day(17), day(20));
if (!has('Paket Donat & Roti Tawar')) ins.run(m.id, 'fixed', 'Paket Donat & Roti Tawar', 'Paket isi pasti, sudah dipilih toko.', null,
  JSON.stringify([{ name: 'Donat gula', qty: 1, normal_price: 8000 }, { name: 'Salt bread', qty: 1, normal_price: 12000 }, { name: 'Roti tawar', qty: 1, normal_price: 18000 }]),
  'halal', JSON.stringify(['gluten', 'telur', 'susu']), '', 22000, 38000, 4, day(16), day(19));
// Data lama (sebelum fitur baru): lengkapi supaya tampil benar
db.prepare("UPDATE boxes SET possible_items='donat gula, roti tawar, roti sosis, croissant', halal_status='halal', allergens=? WHERE merchant_id=? AND kind='surprise' AND possible_items IS NULL")
  .run(JSON.stringify(['gluten', 'telur', 'susu']), m.id);
console.log('Seed selesai. Halaman admin: http://localhost:3000/admin . Akun (password: password123): admin@eman.test, customer@eman.test, merchant@eman.test');
