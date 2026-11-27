# Eman Backend

Node.js + SQLite, **tanpa dependency** (tidak perlu `npm install`). Butuh Node 22.13+.

## Jalankan
```
cp .env.example .env      # (Windows: copy .env.example .env)
npm run seed              # isi data contoh (opsional)
npm run dev               # server jalan + Chrome terbuka otomatis (http://localhost:3000)
npm test                  # tes alur utama
```
Akun seed (password `password123`): admin@eman.test, customer@eman.test, merchant@eman.test.

## Website
Website (folder `public/`) disajikan oleh server yang sama: buka `http://localhost:3000`. Halaman: Beranda, Jelajahi, Detail box + checkout, Pesanan saya (QR + kode 6 digit), Dashboard merchant, Admin. QR dibuat dengan library dari CDN (butuh internet).

## Halaman admin
Buka `http://localhost:3000/admin` (terpisah dari website biasa, sesi login sendiri). Isinya: Ringkasan, Verifikasi merchant, Merchant aktif, Transaksi, Listing. Akun admin tidak bisa didaftarkan dari website: pakai `npm run seed` (admin@eman.test) atau `npm run make-admin -- email@kamu.com`.

## Endpoint (kirim token: `Authorization: Bearer <token>`)
| Method | Path | Akses |
|---|---|---|
| POST | /api/auth/register | publik (`password` + `password_confirm` harus sama; `role`: customer / merchant, merchant cukup `shop_name`) |
| POST | /api/auth/login | publik |
| GET | /api/auth/me | login |
| GET | /api/boxes?q=&category=&kind= | **publik** (lihat tanpa login); `kind` = `surprise` atau `fixed` |
| GET | /api/boxes/:id | **publik** |
| POST | /api/vouchers/check | publik |
| POST | /api/orders | **customer login** (`box_id`, `qty` 1-2, `pay_method`, `voucher_code`) |
| GET | /api/orders, /api/orders/:id | customer |
| POST | /api/orders/:id/late | customer (hanya memberi tahu merchant) |
| GET | /api/merchant/boxes, /api/merchant/orders | merchant |
| PUT | /api/merchant/profile | merchant: data toko + legalitas (halaman sebelum listing) |
| POST | /api/boxes | merchant terverifikasi: `kind: surprise` (wajib `possible_items`, boleh 1 jenis) atau `fixed` (wajib `items[]` + harga normal); wajib `halal_status` & `allergens` |
| PUT | /api/boxes/:id | merchant (ubah stok/aktif) |
| POST | /api/orders/pickup | merchant (`token` hasil scan QR, atau `code` 6 digit) |
| GET | /api/admin/merchants | admin (pending; `?status=verified`) |
| POST | /api/admin/merchants/:id/verify | admin |
| GET | /api/admin/stats, /api/admin/orders, /api/admin/boxes | admin |
| POST | /api/admin/boxes/:id/active | admin (nonaktifkan/aktifkan listing) |
| GET/POST | /api/support/tickets, /api/support/tickets/:id, .../messages, .../resolve, /api/support/unread | chat & aduan merchant ↔ admin |
| GET/PUT/DELETE | /api/favorites, /api/favorites/ids, /api/favorites/:merchantId | customer: toko favorit |

### Keranjang, pembayaran, ulasan, dampak, notifikasi, lokasi
| Method | Path | Akses |
|---|---|---|
| POST | /api/checkout | customer: `items:[{box_id,qty}]` (satu toko, maks 8 item, 1-2 per listing), `pay_method`, `voucher_code`. Membuat pesanan `pending` + tagihan; stok ditahan sampai tagihan kedaluwarsa |
| GET | /api/payments/config | publik: `mode` = `xendit` atau `sim` |
| GET | /api/payments/:group | customer: status pembayaran + pesanan |
| POST | /api/payments/:group/check | customer: tanya langsung ke Xendit (berguna bila webhook belum sampai) |
| POST | /api/payments/:group/simulate | customer, **hanya mode sim** |
| POST | /api/payments/:group/cancel | customer: batalkan tagihan yang BELUM dibayar |
| POST | /api/webhooks/xendit | Xendit (header `x-callback-token`): invoice PAID -> pesanan LUNAS otomatis; EXPIRED -> stok kembali |
| POST | /api/orders/:id/review | customer: `rating` 1-5 + `comment`, setelah pesanan diambil |
| GET | /api/merchants/:id/reviews, /api/merchant/reviews | publik / merchant |
| GET | /api/impact, /api/impact/community | customer / publik: porsi terselamatkan, hemat, estimasi kg & CO2e |
| GET | /api/notifications, POST /api/notifications/read | customer: bel notifikasi + pengingat pickup |
| PUT | /api/auth/location | customer: lokasi (`label, city, lat, lng` atau `clear:true`) |
| PUT | /api/merchant/location | merchant: titik toko (`lat, lng`) |
| GET | /api/boxes?lat=&lng=&radius=&city=&q= | publik: urut terdekat (`distance_km`), `q` juga mencari kota/alamat |
| GET | /api/admin/payments, /api/admin/reviews, DELETE /api/admin/reviews/:id | admin |

### Pasang webhook Xendit
1. Isi `XENDIT_SECRET_KEY` dan `XENDIT_CALLBACK_TOKEN` di `.env` (lihat `.env.example`), restart `npm run dev`.
2. Xendit tidak bisa menjangkau `localhost`. Jalankan tunnel, mis. `ngrok http 3000`, lalu isi `PUBLIC_BASE_URL` dengan alamat https dari ngrok.
3. Dashboard Xendit -> Settings -> Developers -> Webhooks: isi **Invoices paid** dan **Invoices expired** dengan `https://<alamat-ngrok>/api/webhooks/xendit`.
4. Tes dari dashboard (tombol "Test and save"), lalu coba checkout. Tanpa tunnel pun status bisa disinkronkan lewat tombol "Cek status pembayaran".
Webhook memeriksa token (timing-safe), nominal (paid_amount >= tagihan), dan idempotent (kiriman ulang diabaikan).

## Aturan bisnis yang sudah dikodekan
- Belum login: hanya bisa melihat box. Pesan wajib login sebagai customer.
- Merchant: daftar -> isi Profil toko (alamat, jam buka, NIB, Google Maps, foto toko, halal, rekening, setuju peraturan) -> admin memeriksa dan menyetujui -> baru bisa membuat listing.
- Dua jenis listing: **Surprise Bag** (blind box, wajib menyebut kemungkinan isi, boleh 1 jenis) dan **Produk isi pasti** (item + harga normal; nilai asli dihitung otomatis). Keduanya wajib status halal dan kemungkinan alergen.
- Tidak ada reservasi: pesanan dibuat `pending` saat checkout (stok ditahan), menjadi **LUNAS** (`paid`) saat Xendit mengirim webhook / pembayaran simulasi. Tagihan yang tidak dibayar kedaluwarsa dan stok kembali. Saat merchant konfirmasi pickup, pesanan jadi `picked_up`.
- Lewat jam pickup tanpa diambil: otomatis `no_show`, dana **hangus** (`forfeited`, tidak dikembalikan), tanpa pengecualian. Tidak ada pembatalan atau refund oleh customer.
- Kode pickup 6 digit = cadangan jika QR tidak terbaca; merchant tidak melihat kodenya, hanya memasukkan yang ditunjukkan customer.

## Belum ada (sengaja)
Pengiriman (hanya pickup), refund otomatis untuk pembayaran yang masuk setelah kedaluwarsa (ditandai `paid_late` di admin, refund manual lewat Xendit), pengiriman email (kode verifikasi masih dicetak di terminal).
