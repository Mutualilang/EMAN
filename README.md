# Instruksi Penggunaan EMAN

Marketplace makanan surplus (blind box / Surprise Bag). Customer bisa membeli makanan sisa berkualitas dengan harga hemat, merchant menjual surplus mereka, dan admin memverifikasi toko serta memantau transaksi.

Repositori: [https://github.com/<username>/<nama-repo>](https://github.com/Mutualilang/EMAN.git)

---

# BAGIAN 1 — MANUAL PROSES INSTALASI

## 1. Dependencies

### Perangkat lunak yang harus terpasang
| Kebutuhan | Versi | Keterangan |
|---|---|---|
| Node.js | **22.13 atau lebih baru** | Wajib. Backend memakai modul `node:sqlite` bawaan Node, jadi versi lama tidak bisa. Cek dengan `node -v` |
| npm | bawaan Node.js | |
| Git | terbaru | Untuk mengunduh (clone) repositori |
| Google Chrome | terbaru | Dibuka otomatis oleh `npm run dev` dan dipakai tes Selenium |
| Koneksi internet | - | Untuk memuat library QR code (CDN) dan font Google |

### Dependencies proyek
| Bagian | Package | Cara pasang |
|---|---|---|
| `backend/` | **Tidak ada dependency npm.** Server HTTP, database SQLite, dan pembacaan `.env` memakai modul bawaan Node.js | Tidak perlu `npm install` |
| `qa-selenium/` | `selenium-webdriver` ^4.25.0 | `npm install` (hanya untuk menjalankan tes otomatis) |

### Library yang dimuat dari internet (CDN)
- `qrcode-generator` 1.4.4 (cdnjs.cloudflare.com), untuk membuat QR code pesanan
- Font *Bricolage Grotesque* dan *DM Sans* (Google Fonts)

### Layanan opsional
- **Xendit** (mode Test), untuk pembayaran sungguhan. Jika tidak diisi, aplikasi otomatis memakai **mode simulasi** (ada tombol "Simulasikan pembayaran"), jadi tidak wajib.
- **ngrok** (opsional), hanya jika ingin menguji webhook Xendit dari localhost.

## 2. Langkah Instalasi

**1. Unduh repositori**
```
git clone https://github.com/<username>/<nama-repo>.git
cd <nama-repo>/backend
```

**2. Pastikan versi Node.js sesuai**
```
node -v
```
Hasilnya harus `v22.13.0` atau lebih baru.

**3. Buat file konfigurasi `.env`**
```
cp .env.example .env
```
Pengguna Windows (CMD): `copy .env.example .env`

Buka file `.env`, lalu ubah minimal `JWT_SECRET` menjadi teks acak yang panjang. Isi bagian Xendit boleh dikosongkan (mode simulasi).

| Variabel | Fungsi | Default |
|---|---|---|
| `PORT` | Port server | `3000` |
| `JWT_SECRET` | Kunci rahasia token login | (wajib diganti) |
| `CORS_ORIGIN` | Origin yang diizinkan | `*` |
| `DB_FILE` | Lokasi database SQLite | `./data/eman.db` |
| `XENDIT_SECRET_KEY` | API key Xendit (kosong = mode simulasi) | kosong |
| `XENDIT_CALLBACK_TOKEN` | Token verifikasi webhook Xendit | kosong |
| `PUBLIC_BASE_URL` | Alamat publik (untuk redirect/webhook) | `http://localhost:3000` |
| `PAYMENT_WINDOW_MIN` | Batas waktu bayar (menit) | `30` |

**4. Isi data contoh (disarankan)**
```
npm run seed
```
Perintah ini membuat 3 akun contoh dan 2 listing contoh. Aman dijalankan berulang.
NOTE: ini cuman run backend, bikin mock data, harus run dev dlu baru bisa dibuka portnya (but you already know that, right?)

**5. Jalankan server**
```
npm run dev
```
Server berjalan di http://localhost:3000 dan Chrome terbuka otomatis. Database dan folder `data/` dibuat otomatis saat pertama kali jalan. Untuk menghentikan server, tekan `Ctrl + C`.

Jika tidak ingin Chrome terbuka otomatis, atau untuk mode produksi biasa:
```
npm start
```

**6. Verifikasi instalasi berhasil**
- Buka http://localhost:3000/api/health. Harus muncul `{"status":"ok", ...}`
- Buka http://localhost:3000. Halaman beranda Eman tampil
- (Opsional) Jalankan tes alur utama di terminal lain: `npm test`

## 3. Akun Contoh (hasil `npm run seed`)

Password semua akun: `password123`

| Peran | Email | Akses |
|---|---|---|
| Admin | admin@eman.test | http://localhost:3000/admin |
| Customer | customer@eman.test | http://localhost:3000 |
| Merchant | merchant@eman.test | http://localhost:3000 (menu Merchant) |

Menjadikan akun yang sudah terdaftar sebagai admin:
```
npm run make-admin -- email@kamu.com
```
Setelah itu keluar dan masuk lagi di website.

## 4. (Opsional) Mengaktifkan Pembayaran Xendit

1. Buat akun Xendit dan aktifkan mode **Test**.
2. Di Dashboard Xendit: *Settings → Developers → API keys*, buat key dengan izin *Money-in products: Write* dan *Read*. Isi `XENDIT_SECRET_KEY` di `.env`.
3. Di *Settings → Developers → Webhooks*, salin "Webhook verification token" ke `XENDIT_CALLBACK_TOKEN`.
4. Xendit tidak bisa menjangkau `localhost`. Jalankan `ngrok http 3000`, lalu isi `PUBLIC_BASE_URL` dengan alamat https dari ngrok.
5. Di Dashboard Xendit, isi webhook **Invoices paid** dan **Invoices expired** dengan `https://<alamat-ngrok>/api/webhooks/xendit`.
6. Restart `npm run dev`.

Tanpa tunnel pun status pembayaran tetap bisa disinkronkan lewat tombol "Cek status pembayaran".

## 5. (Opsional) Menjalankan Tes Otomatis Selenium

Server Eman harus sedang berjalan (`npm run dev` di folder `backend`) dan database sudah di-seed.
```
cd qa-selenium
npm install
npm test
```
Chrome akan terbuka sendiri dan menjalankan 19 test case. Jangan sentuh mouse/keyboard sampai selesai. Hasilnya ada di `qa-selenium/reports/report.html`.

| Perintah | Fungsi |
|---|---|
| `npm test` | Chrome terlihat |
| `npm run test:headless` | Tanpa jendela Chrome |

## 6. Masalah Umum

| Masalah | Solusi |
|---|---|
| Error `node:sqlite` tidak ditemukan | Versi Node.js terlalu lama. Pasang Node.js 22.13+ |
| `EADDRINUSE` / port 3000 dipakai | Ubah `PORT` di `.env`, atau hentikan aplikasi lain yang memakai port itu |
| Chrome tidak terbuka otomatis | Buka http://localhost:3000 manual |
| QR code tidak muncul | Cek koneksi internet (library QR dimuat dari CDN) |
| Tes Selenium: "Server Eman tidak terjangkau" | Jalankan `npm run dev` di folder `backend` dulu |
| Tes Selenium: "Unable to obtain driver for chrome" | Pastikan Chrome terpasang dan internet aktif |

---

# BAGIAN 2 — MANUAL PENGGUNAAN

Eman memiliki tiga peran: **Customer** (pembeli), **Merchant** (penjual), dan **Admin**. Bahasa tampilan bisa diganti Indonesia/English lewat tautan di bagian bawah halaman.

## A. Customer

### 1. Mendaftar dan masuk
1. Buka http://localhost:3000, lalu klik **Masuk / Daftar**.
2. Pilih daftar sebagai **Customer**, isi nama, email, kata sandi, dan konfirmasi kata sandi (harus sama).
3. Tanpa login, pengunjung hanya bisa **melihat** box. Memesan wajib login.

### 2. Mencari box
1. Klik **Jelajahi**.
2. Cari lewat kolom pencarian (nama box, kota, atau alamat), atau filter berdasarkan kategori dan jenis box.
3. Atur lokasi untuk mengurutkan box dari yang **terdekat**.
4. Dua jenis box:
   - **Surprise Bag**: isi kejutan; toko hanya menyebut kemungkinan isinya.
   - **Produk isi pasti**: isi dan harga normal ditampilkan jelas.
5. Setiap box menampilkan status **halal** dan **kemungkinan alergen**. Baca sebelum membeli.
6. Klik ikon favorit untuk menyimpan toko ke daftar **Toko favorit**.

### 3. Memesan
1. Klik sebuah box untuk melihat detail (jam pickup, harga, stok, ulasan toko).
2. Klik **Tambah ke keranjang**. Aturan keranjang: satu keranjang hanya untuk **satu toko**, maksimal 8 item, dan 1-2 porsi per listing.
3. Buka **Keranjang**, pilih metode pembayaran, dan masukkan kode voucher jika ada.
4. Klik checkout. Pesanan berstatus **menunggu pembayaran** dan stok ditahan sampai batas waktu bayar (default 30 menit).

### 4. Membayar
- **Mode Xendit:** Anda diarahkan ke halaman tagihan Xendit. Setelah bayar, status otomatis menjadi **LUNAS**. Jika belum berubah, klik **Cek status pembayaran**.
- **Mode simulasi:** klik **Simulasikan pembayaran** untuk menandai pesanan LUNAS.
- Tagihan yang tidak dibayar akan kedaluwarsa dan stok kembali. Tagihan yang belum dibayar bisa dibatalkan sendiri.

### 5. Mengambil pesanan
1. Buka **Pesanan saya**. Setiap pesanan LUNAS menampilkan **QR code** dan **kode 6 digit**.
2. Datang ke toko pada **jam pickup**, lalu tunjukkan QR code ke merchant. Jika QR tidak terbaca, sebutkan kode 6 digit.
3. Setelah merchant mengonfirmasi, status menjadi **Diambil**.
4. Pengingat pickup muncul di ikon **notifikasi** (lonceng).

### 6. Setelah pesanan diambil
- Beri **ulasan**: rating 1-5 dan komentar.
- Lihat **dampak** Anda: jumlah porsi yang diselamatkan, penghematan, serta estimasi kg makanan dan CO2e.

### 7. Aturan penting
- Pesanan yang tidak diambil sampai jam pickup berakhir otomatis menjadi **no-show** dan dana **hangus** (tidak dikembalikan).
- Tidak ada pembatalan atau refund oleh customer setelah pembayaran.
- Jika terlambat, gunakan tombol **Terlambat** pada pesanan untuk memberi tahu merchant (hanya pemberitahuan).
- Hanya tersedia **pickup** (tidak ada pengiriman).

### 8. Bantuan
Menu **Bantuan** (support) dipakai untuk chat dan aduan.

## B. Merchant

### 1. Mendaftar dan melengkapi profil toko
1. Klik **Daftar sebagai merchant** (tautan di bagian bawah halaman) dan isi data akun serta nama toko.
2. Masuk ke menu **Merchant**. Sebelum bisa berjualan, lengkapi **Profil toko**: alamat, kota, jam buka, NIB, tautan Google Maps, foto toko, status halal, rekening bank, dan centang persetujuan peraturan.
3. Tentukan titik lokasi toko (latitude/longitude) agar tampil di pencarian terdekat.
4. Tunggu **verifikasi admin**. Listing baru bisa dibuat setelah toko terverifikasi.

### 2. Membuat listing
1. Buka dashboard merchant, lalu buat listing baru dan pilih jenisnya:
   - **Surprise Bag**: wajib mengisi *kemungkinan isi* (boleh hanya 1 jenis).
   - **Produk isi pasti**: isi daftar item beserta harga normal; nilai asli dihitung otomatis.
2. Untuk kedua jenis, wajib mengisi **status halal** dan **alergen**, harga, stok, serta jam pickup (mulai dan selesai).
3. Centang persetujuan aturan, lalu simpan.

### 3. Mengelola listing dan pesanan
- Ubah **stok** atau aktifkan/nonaktifkan listing kapan saja.
- Lihat daftar pesanan masuk dan **ulasan** dari pelanggan.

### 4. Memproses pengambilan (pickup)
1. Saat customer datang, **scan QR code** miliknya.
2. Jika QR tidak terbaca, masukkan **kode 6 digit** yang ditunjukkan customer (merchant tidak bisa melihat kodenya sendiri).
3. Pesanan berubah menjadi **Diambil**.

### 5. Bantuan
Gunakan menu **Bantuan** untuk chat atau mengajukan aduan ke admin.

## C. Admin

1. Buka http://localhost:3000/admin (terpisah dari website biasa, dengan sesi login sendiri). Akun admin tidak bisa didaftarkan dari website; gunakan `npm run seed` atau `npm run make-admin -- email@kamu.com`.
2. Menu yang tersedia:
   - **Ringkasan**: statistik platform.
   - **Verifikasi merchant**: periksa data toko yang menunggu, lalu setujui.
   - **Merchant aktif**: daftar merchant terverifikasi.
   - **Transaksi**: semua pesanan dan pembayaran (pembayaran yang masuk setelah kedaluwarsa ditandai `paid_late`; refund dilakukan manual lewat Xendit).
   - **Listing**: aktifkan/nonaktifkan listing bermasalah.
   - **Ulasan**: hapus ulasan yang tidak pantas.
   - **Bantuan**: membalas chat dan aduan dari merchant.
