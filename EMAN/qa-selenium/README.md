# Pengujian Otomatis Eman dengan Selenium

Proyek ini menjalankan **19 test case** pada website Eman memakai Selenium WebDriver (JavaScript),
lalu membuat **laporan HTML** (tabel test case + screenshot bukti) di folder `reports/`.

## Yang dibutuhkan
- Node.js (sudah ada, dipakai backend Eman)
- Google Chrome (sudah ada)
- Backend Eman bisa jalan (`npm run dev`) dan database sudah di-seed (`npm run seed`) agar ada akun admin/merchant dan listing

## Langkah menjalankan (di VS Code)
1. **File → Open Folder**, pilih folder `qa-selenium` ini.
2. Buka terminal (**Terminal → New Terminal**), lalu pasang Selenium sekali saja:
   ```
   npm install
   ```
3. Di VS Code lain (atau terminal kedua) jalankan server Eman: buka folder `backend`, lalu `npm run dev`. Biarkan tetap jalan.
4. Kembali ke terminal `qa-selenium`, jalankan:
   ```
   npm test
   ```
   Chrome akan terbuka sendiri dan mengklik-klik website. **Jangan sentuh mouse/keyboard** sampai selesai.
5. Setelah selesai, terminal menampilkan ringkasan. Buka `reports/report.html` (klik kanan → Open with Live Server, atau klik dua kali di File Explorer).

## Pilihan menjalankan
| Perintah | Fungsi |
|---|---|
| `npm test` | Chrome terlihat |
| `npm run test:headless` | Tanpa jendela Chrome (lebih cepat) |
| `set SLOW_MS=500&& npm test` (Windows CMD) atau `$env:SLOW_MS=500; npm test` (PowerShell) | Pelan, enak ditonton untuk demo |
| `set BASE_URL=http://localhost:3000&& npm test` | Ganti alamat website |

Akun admin dan merchant default `admin@eman.test` / `merchant@eman.test` dengan kata sandi `password123`.
Jika akunmu berbeda, set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MERCHANT_EMAIL`, `MERCHANT_PASSWORD`.

## Isi folder
| File | Fungsi |
|---|---|
| `tests/eman.test.js` | Daftar test case (langkah, hasil diharapkan, kode Selenium). **Ini yang kamu baca dan tambah.** |
| `lib/helpers.js` | Fungsi bantu: tunggu elemen, klik, ketik, screenshot |
| `lib/runner.js` | Menjalankan tes dan membuat laporan |
| `config.js` | Alamat website, akun, timeout |
| `run.js` | Titik masuk (membuka Chrome, menjalankan semua tes) |
| `reports/` | Hasil: `report.html`, `results.json`, `screenshots/` |

## Cara membaca satu test case
```js
test({ id: 'TC-09', title: '...', steps: [...], expected: '...' }, async (ctx) => {
  await h.goto('/#/box/1');          // 1. buka halaman
  await h.click('#addcart');         // 2. klik tombol (dicari lewat CSS selector)
  await h.waitText('#cart-n', '1');  // 3. ASSERTION: lencana keranjang harus bertuliskan 1
});
```
Jika langkah/assertion gagal, status jadi **FAIL**, pesan masuk ke kolom "Hasil aktual", dan screenshot kegagalan tersimpan.

## Menambah test case sendiri
Salin satu blok `test(...)` di `tests/eman.test.js`, ganti `id`, `title`, `steps`, `expected`, dan isinya.
Untuk mencari selector elemen: di Chrome klik kanan elemen → **Inspect**, lihat `id` atau `class`-nya.

## Catatan penting
- **Data uji:** tiap run membuat akun baru `qa.<angka>@eman.test` di database kamu. Aman, tapi sebaiknya jangan dijalankan di database produksi.
- **Mode Xendit:** TC-11 membuat tagihan Test sungguhan di Xendit, lalu TC-13 membatalkannya agar stok kembali. Tidak ada uang yang bergerak. Jika `.env` belum berisi kunci Xendit, aplikasi memakai mode simulasi dan TC-12 menekan tombol simulasi sampai LUNAS (TC-13 otomatis dilewati).
- **TC-13 "SKIP"** bukan kegagalan: tes dilewati karena kondisinya tidak berlaku (tagihan sudah lunas).
- Tes mengandalkan teks tampilan berbahasa Indonesia. Jika teks di aplikasi diubah, sesuaikan tes.

## Masalah umum
| Pesan | Solusi |
|---|---|
| `Server Eman tidak terjangkau` | Jalankan `npm run dev` di folder `backend` dulu |
| `Unable to obtain driver for chrome` | Pastikan Chrome terpasang dan internet aktif (Selenium mengunduh driver otomatis saat pertama kali) |
| `Elemen tidak ditemukan: ...` | Lihat screenshot kegagalan; bisa jadi bug sungguhan atau selector perlu disesuaikan |
| TC-17 / TC-19 gagal | Akun admin/merchant di databasemu berbeda; set variabel akun di atas |
