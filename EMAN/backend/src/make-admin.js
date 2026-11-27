// Jadikan akun yang sudah terdaftar sebagai admin: npm run make-admin -- email@contoh.com
const db = require('./db');
const email = String(process.argv[2] || '').trim().toLowerCase();
if (!email) { console.log('Pemakaian: npm run make-admin -- email@contoh.com'); process.exit(1); }
const r = db.prepare("UPDATE users SET role='admin' WHERE email=?").run(email);
if (!r.changes) { console.log('Akun dengan email itu tidak ditemukan. Daftar dulu sebagai customer, lalu jalankan lagi.'); process.exit(1); }
console.log(`${email} sekarang admin. Keluar lalu masuk lagi di website.`);
