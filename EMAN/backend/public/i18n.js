/* Eman — pilihan bahasa Indonesia / English.
   Bahasa disimpan di localStorage (eman_lang). Indonesia = teks asli, Inggris = diterjemahkan di browser
   lewat kamus di bawah. Teks yang belum ada di kamus tetap tampil dalam bahasa Indonesia. */
(function () {
  var lang = 'id';
  try { lang = localStorage.getItem('eman_lang') === 'en' ? 'en' : 'id'; } catch (e) {}
  window.__lang = lang;
  document.documentElement.lang = lang;
  window.setLang = function (l) { try { localStorage.setItem('eman_lang', l); } catch (e) {} location.reload(); };
  if (lang !== 'en') return;

  var D = {};
  function add(o) { for (var k in o) D[k] = o[k]; }
  window.__D = D;
  add({
    'Jelajahi': 'Explore', 'Pesanan': 'Orders', 'Favorit': 'Favorites', 'Profil': 'Profile', 'Masuk': 'Log in', 'Daftar': 'Sign up',
    'Keluar': 'Log out', 'Surplus food marketplace': 'Surplus food marketplace',
    'Selamatkan makanan enak, hemat di kantong.': 'Save good food, save money.',
    'Eman menghubungkanmu dengan bakery dan jajanan pasar. Dapatkan Surprise Bag dari makanan sisa yang masih layak, atau produk dengan isi dan harga yang jelas, setelah jam operasional dan dengan harga lebih terjangkau.': 'Eman connects you with bakeries and market snack stalls. Get a Surprise Bag of leftover food that is still good, or a product with clear contents and price, after opening hours and at a lower price.',
    'Daftar gratis': 'Sign up free', 'Kamu bisa menjelajah tanpa akun. Masuk hanya diperlukan saat membeli.': 'You can browse without an account. You only need to log in when buying.',
    'Cara menggunakan Eman': 'How to use Eman', 'Langkah satu: Temukan': 'Step one: Find',
    'Lihat Surprise Bag dan produk dari bakery dan jajanan pasar di sekitarmu. Masuk ke akunmu saat siap membeli.': 'Browse Surprise Bags and products from bakeries and market stalls near you. Log in when you are ready to buy.',
    'Langkah dua: Bayar': 'Step two: Pay', 'Langkah tiga: Ambil dengan QR': 'Step three: Pick up with QR', 'Langkah empat: Nikmati': 'Step four: Enjoy',
    'Temukan': 'Find', 'Bayar': 'Pay', 'Ambil dengan QR': 'Pick up with QR', 'Nikmati': 'Enjoy',
    'Surprise Bag': 'Surprise Bag', 'Produk isi pasti': 'Fixed-content product', 'Segera berakhir': 'Ending soon',
    'Kenapa pakai Eman?': 'Why Eman?',
    'Pembeli dapat harga lebih hemat dengan informasi yang jelas. Toko punya cara menjual sisa makanan layak tanpa ada yang terbuang.': 'Buyers get lower prices with clear information. Shops get a way to sell good leftover food with nothing wasted.',
    'Harga lebih murah': 'Lower prices', 'Makanan layak dijual jauh di bawah harga normalnya, dan harga normal selalu ditampilkan.': 'Good food is sold far below its normal price, and the normal price is always shown.',
    'Merchant terverifikasi': 'Verified merchants', 'Setiap toko mengisi data usaha dan diperiksa admin sebelum bisa berjualan.': 'Every shop submits business details and is checked by an admin before it can sell.',
    'Info halal dan alergen jelas': 'Clear halal and allergen info', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen.': 'Every listing must state its halal status and possible allergens.',
    'Pickup mudah dengan QR': 'Easy pickup with QR', 'Tunjukkan QR atau kode 6 digit ke kasir saat jendela pickup.': 'Show the QR or 6-digit code to the cashier during the pickup window.',
    'Solusi untuk merchant': 'For merchants', 'Alat sederhana untuk memanfaatkan sisa produksi dan menjaga makanan layak tetap sampai ke pembeli.': 'Simple tools to turn leftovers into sales and get good food to buyers.',
    'Jual sisa produksi sebagai blind box. Kamu menulis daftar kemungkinan isi, jadi pembeli tahu apa yang mungkin didapat.': 'Sell leftovers as a blind box. You list the possible contents, so buyers know what they might get.',
    'Untuk: Bakery, jajanan pasar, dan lainnya': 'For: bakeries, market snacks and more',
    'Jual item tertentu dengan harga lebih murah. Isi dan harga normal ditampilkan jelas, misalnya 1 donat, 1 salt bread, 1 roti tawar.': 'Sell specific items at a lower price. Contents and normal price are shown clearly, e.g. 1 donut, 1 salt bread, 1 loaf of bread.',
    'Untuk: Bakery, kafe, dan toko makanan': 'For: bakeries, cafes and food shops',
    'Verifikasi toko': 'Shop verification', 'Lengkapi data usaha, izin, dan status halal. Admin memeriksa sebelum listing pertamamu tayang.': 'Complete your business details, permits and halal status. An admin checks them before your first listing goes live.',
    'Untuk: Semua merchant': 'For: all merchants', 'Daftar sebagai merchant': 'Sign up as a merchant',
    'Pertanyaan umum': 'FAQ', 'Apakah saya harus punya akun?': 'Do I need an account?',
    'Untuk melihat-lihat tidak perlu. Akun dibutuhkan saat membeli. Daftar gratis dan cepat.': 'Not to browse. You need an account when buying. Signing up is free and quick.',
    'Apa bedanya Surprise Bag dan Produk isi pasti?': 'What is the difference between a Surprise Bag and a fixed-content product?',
    'Surprise Bag adalah blind box: toko menyebut daftar kemungkinan isinya, tetapi isi persisnya kejutan. Produk isi pasti menyebut item apa saja yang kamu dapat beserta harga normalnya.': 'A Surprise Bag is a blind box: the shop lists the possible contents, but the exact contents are a surprise. A fixed-content product lists exactly which items you get and their normal prices.',
    'Bagaimana dengan alergi dan halal?': 'What about allergies and halal?', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen. Periksa informasinya sebelum membayar.': 'Every listing must state its halal status and possible allergens. Check the information before paying.',
    'Bagaimana pembayarannya?': 'How does payment work?', 'Pembayaran dilakukan penuh di awal saat memesan (QRIS, transfer bank, atau kartu debit/kredit). Tidak ada reservasi tanpa bayar.': 'You pay in full upfront when ordering (QRIS, bank transfer, or debit/credit card). There are no unpaid reservations.',
    'Bagaimana jika saya tidak mengambil pesanan?': 'What if I do not pick up my order?', 'Jika pesanan tidak diambil sampai jendela pickup tutup, dana tidak dikembalikan (hangus). Tidak ada pengecualian.': 'If the order is not picked up before the pickup window closes, the money is not refunded (forfeited). No exceptions.',
    'Apakah ada pengantaran?': 'Is there delivery?', 'Saat ini hanya ambil sendiri (pickup) di toko.': 'For now, pickup at the shop only.',
    'Syarat & Ketentuan': 'Terms & Conditions', 'Kebijakan Privasi': 'Privacy Policy', 'Hubungi kami': 'Contact us', 'Keamanan pangan': 'Food safety',
    'Copyright © 2026 Eman. Seluruh hak dilindungi.': 'Copyright © 2026 Eman. All rights reserved.',
    'Menu utama': 'Main menu', 'Langkah sebelumnya': 'Previous step', 'Langkah berikutnya': 'Next step', 'Langkah 1': 'Step 1', 'Langkah 2': 'Step 2', 'Langkah 3': 'Step 3', 'Langkah 4': 'Step 4',
    'Ilustrasi langkah 1': 'Step 1 illustration', 'Ilustrasi langkah 2': 'Step 2 illustration', 'Ilustrasi langkah 3': 'Step 3 illustration', 'Ilustrasi langkah 4': 'Step 4 illustration', 'Footer': 'Footer',
    'Penawaran di dekatmu': 'Offers near you', 'Cari listing atau merchant': 'Search listings or merchants', 'Kategori': 'Category', 'Semua kategori': 'All categories', 'Bakery': 'Bakery', 'Jajanan pasar': 'Market snacks', 'Lainnya': 'Other', 'Semua': 'All',
    'Blind box: kemungkinan isi disebutkan, isi persis kejutan.': 'Blind box: possible contents are listed, exact contents are a surprise.', 'Blind box, isi kejutan.': 'Blind box, surprise contents.', 'Isi dan harga normal jelas.': 'Clear contents and normal price.',
    'Halal': 'Halal', 'Non-halal': 'Non-halal', 'Batas konsumsi belum dicantumkan': 'Consume-by date not provided', 'Belum bisa dibeli': 'Not available to buy',
    'Listing dari semua toko tetap ditampilkan. Yang ini pickup-nya sudah berakhir, stoknya habis, atau tokonya sedang ditinjau.': 'Listings from all shops are always shown. These have ended pickup, are sold out, or the shop is under review.',
    'Stok habis': 'Sold out', 'habis': 'sold out', 'Pickup sudah berakhir': 'Pickup ended', 'Toko sedang ditinjau admin': 'Shop under admin review', 'Halal belum diisi': 'Halal status not set',
    'Kembali ke daftar': 'Back to list', 'Paket isi pasti, sudah dipilih toko.': 'Fixed-content pack, chosen by the shop.', 'Isi paket': 'Pack contents', 'Item': 'Item', 'Jml': 'Qty', 'Harga normal': 'Normal price', 'Total harga normal': 'Total normal price',
    'Halal dan alergen': 'Halal and allergens', 'Kemungkinan alergen:': 'Possible allergens:', 'Gluten (gandum)': 'Gluten (wheat)', 'Telur': 'Egg', 'Susu': 'Milk', 'Kacang': 'Peanuts', 'Kedelai': 'Soy', 'Seafood': 'Seafood', 'Wijen': 'Sesame', 'Tidak ada alergen': 'No allergens',
    'Penyimpanan dan kedaluwarsa': 'Storage and expiry', 'Penjual belum mencantumkan batas konsumsi. Tanyakan ke toko saat mengambil.': 'The seller has not provided a consume-by date. Ask the shop when picking up.',
    'Pesanan yang tidak diambil sampai jendela pickup tutup tidak dapat dibatalkan, dan dana tidak dikembalikan (hangus).': 'Orders not picked up before the pickup window closes cannot be cancelled and the money is not refunded (forfeited).',
    'Jumlah': 'Quantity', 'Pembayaran': 'Payment', 'Metode pembayaran': 'Payment method', 'QRIS (GoPay, OVO, DANA, BCA, dan lainnya)': 'QRIS (GoPay, OVO, DANA, BCA and others)', 'Transfer bank': 'Bank transfer', 'Kartu debit / kredit': 'Debit / credit card',
    'Kode voucher': 'Voucher code', 'Voucher': 'Voucher', 'Pakai': 'Apply', 'Subtotal': 'Subtotal', 'Total': 'Total', 'Bayar sekarang': 'Pay now',
    'Pembayaran dilakukan penuh sekarang. Pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan.': 'Payment is made in full now. Paid orders cannot be cancelled or refunded.',
    'Masuk dulu untuk membeli.': 'Log in first to buy.', 'Kamu bisa melihat semua listing tanpa akun.': 'You can view all listings without an account.', 'Masuk untuk membeli': 'Log in to buy',
    'Khusus merchant': 'Merchants only', 'Masuk dengan akun merchant untuk memakai halaman ini.': 'Log in with a merchant account to use this page.',
    'Pembayaran dilakukan penuh di awal. Eman tidak menyediakan reservasi.': 'Payment is made in full upfront. Eman does not offer reservations.',
    'Pembatalan dan pengembalian dana': 'Cancellation and refunds', 'Pesanan yang sudah dibayar tidak dapat dibatalkan dan dananya tidak dikembalikan.': 'Paid orders cannot be cancelled and the money is not refunded.',
    'Pesanan tidak diambil': 'Orders not picked up', 'Jika jendela pickup berakhir dan pesanan belum diambil, dana hangus tanpa pengecualian. Tidak ada denda tambahan. Tombol "Saya terlambat" hanya memberi tahu merchant dan tidak memperpanjang jendela pickup.': 'If the pickup window ends and the order has not been picked up, the money is forfeited without exception. There are no extra fines. The "I am late" button only notifies the merchant and does not extend the pickup window.',
    'Pengambilan pesanan': 'Collecting your order', 'Pesanan hanya bisa diambil langsung di toko (pickup) dengan menunjukkan QR atau kode 6 digit kepada merchant.': 'Orders can only be collected in person at the shop (pickup) by showing the QR or 6-digit code to the merchant.',
    'Isi persisnya ditentukan toko. Pembeli hanya tahu daftar kemungkinan isi, status halal, dan kemungkinan alergen.': 'The exact contents are decided by the shop. Buyers only know the list of possible contents, the halal status, and possible allergens.',
    'Akun': 'Account', 'Akun merchant hanya untuk berjualan. Untuk membeli, gunakan akun customer terpisah.': 'Merchant accounts are for selling only. To buy, use a separate customer account.',
    'Data yang kami simpan': 'Data we store', 'Nama, email, riwayat pesanan, dan untuk merchant data toko serta legalitas usaha.': 'Name, email, order history and, for merchants, shop data and business legality documents.',
    'Kata sandi': 'Password', 'Kata sandi disimpan dalam bentuk terenkripsi (hash) dan tidak pernah bisa dibaca oleh tim Eman.': 'Passwords are stored encrypted (hashed) and can never be read by the Eman team.',
    'Data pembayaran dan bank': 'Payment and bank data', 'Nomor rekening merchant hanya dilihat admin untuk keperluan pencairan dan ditampilkan sebagian (disamarkan).': 'Merchant account numbers are only seen by admins for payouts and are partially masked.',
    'Penggunaan data': 'Use of data', 'Data dipakai hanya untuk menjalankan layanan Eman: pesanan, verifikasi merchant, dan bantuan pengguna.': 'Data is used only to run the Eman service: orders, merchant verification and user support.',
    'Merchant': 'Merchant', 'Kirim aduan atau pertanyaan langsung ke admin lewat': 'Send a complaint or question directly to the admin via', 'Chat admin': 'Admin chat', '(perlu masuk sebagai merchant). Pertanyaan umum ada di': '(requires logging in as a merchant). Common questions are in the', 'FAQ merchant': 'Merchant FAQ',
    'Customer': 'Customer', 'Kirim email ke': 'Send an email to', 'dengan menyebut nomor pesananmu. Ingat: pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan.': 'mentioning your order number. Remember: paid orders cannot be cancelled or refunded.',
    'Setiap listing wajib mencantumkan status halal (Halal atau Non-halal) dan kemungkinan alergen. Baca sebelum membeli.': 'Every listing must state its halal status (Halal or Non-halal) and possible allergens. Read them before buying.',
    'Makanan surplus': 'Surplus food', 'Makanan Eman adalah sisa produksi hari itu yang masih layak. Konsumsi pada hari yang sama atau sesuai catatan dari toko.': 'Eman food is the day\'s leftover production that is still good. Consume it the same day or as noted by the shop.',
    'Penyimpanan': 'Storage', 'Simpan di tempat sejuk dan tertutup. Jika ragu terhadap kondisi makanan, jangan dikonsumsi.': 'Store in a cool, covered place. If you doubt the condition of the food, do not eat it.',
    'Alergi berat': 'Severe allergies', 'Isi Surprise Bag tidak bisa dipilih. Jika alergimu serius, pilih Produk isi pasti atau tanyakan ke toko.': 'Surprise Bag contents cannot be chosen. If your allergy is serious, choose a fixed-content product or ask the shop.',
    'Masuk ke Eman': 'Log in to Eman', 'Belum mau daftar? Kamu tetap bisa melihat semua halaman. Akun hanya dibutuhkan saat membeli.': 'Not ready to sign up? You can still see every page. An account is only needed to buy.',
    'Email': 'Email', 'Email atau kata sandi salah.': 'Wrong email or password.', 'Tutup': 'Close', 'Tampilkan kata sandi': 'Show password', 'Sembunyikan kata sandi': 'Hide password',
    'Buat akun Eman': 'Create an Eman account', 'Nama lengkap': 'Full name', 'Minimal 8 karakter.': 'At least 8 characters.', 'Ulangi kata sandi': 'Repeat password',
    'Saya setuju dengan syarat dan ketentuan serta kebijakan privasi Eman.': 'I agree to the Eman terms and conditions and privacy policy.', 'Buat akun': 'Create account',
    'Nama penanggung jawab': 'Name of person in charge', 'Nama usaha': 'Business name',
    'Setelah mendaftar, kamu akan mengisi data toko lengkap (alamat, jam buka, izin usaha, status halal). Listing baru bisa dibuat setelah admin memverifikasi.': 'After signing up, you will fill in your full shop details (address, opening hours, business permit, halal status). Listings can be created after an admin verifies you.',
    'Centang persetujuan syarat dan ketentuan.': 'Please tick the agreement to the terms and conditions.', 'Edit profil': 'Edit profile', 'Lihat penawaran': 'View offers',
    'Stok habis.': 'Sold out.', 'Listing ini belum bisa dibeli.': 'This listing cannot be bought yet.',
    'Pesanan saya': 'My orders', 'Aktif': 'Active', 'Siap diambil': 'Ready for pickup', 'Sudah dibayar': 'Paid', 'Riwayat': 'History', 'Belum ada riwayat.': 'No history yet.',
    'Toko favorit': 'Favorite shops', 'Belum ada favorit': 'No favorites yet', 'Ketuk ikon hati pada listing untuk menyimpan tokonya di sini.': 'Tap the heart on a listing to save its shop here.',
    'Data akun': 'Account details', 'Akun customer': 'Customer account', 'Ganti email': 'Change email', 'Ganti kata sandi': 'Change password', '(opsional)': '(optional)', 'Kata sandi baru': 'New password', 'Ulangi kata sandi baru': 'Repeat new password',
    'Kata sandi saat ini (wajib untuk ganti kata sandi)': 'Current password (required to change password)', 'Simpan perubahan': 'Save changes',
    'Ringkasan pesanan': 'Order summary', 'Lihat semua pesanan →': 'See all orders →', 'Aturan Eman': 'Eman rules',
    'Bayar penuh di awal, tanpa reservasi, tanpa pembatalan atau refund. Pesanan yang tidak diambil sampai jendela pickup tutup akan hangus.': 'Pay in full upfront, no reservations, no cancellations or refunds. Orders not picked up before the pickup window closes are forfeited.',
    'Baca selengkapnya': 'Read more', 'Kami mengirim kode 6 digit ke email baru untuk memastikan itu milikmu.': 'We send a 6-digit code to the new email to make sure it is yours.',
    'Email baru': 'New email', 'Alasan mengganti email (wajib)': 'Reason for changing email (required)', 'Kata sandi saat ini': 'Current password', 'Kirim kode verifikasi': 'Send verification code',
    'Contoh: email lama sudah tidak dipakai': 'Example: old email is no longer used', 'Masukkan kode': 'Enter code', 'Kode 6 digit': '6-digit code', 'Verifikasi dan ganti email': 'Verify and change email',
    'Mode pengembangan: belum ada layanan email, jadi kodenya tampil di terminal tempat': 'Development mode: there is no email service yet, so the code appears in the terminal where', 'berjalan.': 'is running.',
    'Tunjukkan QR ke kasir': 'Show the QR to the cashier', 'Tunjukkan ke kasir': 'Show to the cashier', 'Atau sebutkan kode 6 digit': 'Or say the 6-digit code', 'Jika QR gagal dipindai, sebutkan kode cadangan ini:': 'If the QR fails to scan, say this backup code:',
    'Saya terlambat': 'I am late', 'Jika tidak diambil sampai jendela tutup, dana tidak dikembalikan (hangus).': 'If not picked up before the window closes, the money is not refunded (forfeited).',
    'Keluar dari akun?': 'Log out?', 'Apakah kamu yakin ingin keluar?': 'Are you sure you want to log out?', 'Batal': 'Cancel', 'Ya, keluar': 'Yes, log out', 'Ya, simpan': 'Yes, save',
    'Pickup berhasil, selamat menikmati.': 'Pickup complete, enjoy!', 'Cari blind box lagi': 'Find another blind box', 'Jendela pickup sudah tutup.': 'The pickup window has closed.', 'Cari blind box lain': 'Find another blind box',
    'Belum ada penawaran yang cocok': 'No matching offers yet', 'Coba ubah filter atau kata kunci pencarianmu.': 'Try changing your filters or search keywords.',
    'Kemungkinan isi': 'Possible contents', 'Ini Surprise Bag: kamu mendapat beberapa dari daftar di atas. Isi persisnya ditentukan toko dan tidak bisa dipilih.': 'This is a Surprise Bag: you get some items from the list above. The exact contents are decided by the shop and cannot be chosen.', 'Belum diisi': 'Not filled in',
    'Akun merchant hanya untuk berjualan.': 'Merchant accounts are for selling only.', 'Untuk membeli, gunakan akun customer yang terpisah dari akun merchant.': 'To buy, use a customer account separate from the merchant account.',
    'Pindah ke akun customer': 'Switch to customer account', 'Masuk / daftar akun customer': 'Log in / sign up as customer', 'Daftar dengan email yang berbeda dari akun merchant.': 'Sign up with a different email from your merchant account.',
    'Masuk untuk melihat pesananmu': 'Log in to see your orders', 'Kamu masih bisa menjelajah tanpa akun.': 'You can still browse without an account.', 'Tidak ada pesanan aktif.': 'No active orders.', 'Cari penawaran': 'Find offers',
    'Pilih kategori atau cari nama toko dan listing.': 'Choose a category or search shop and listing names.', 'Jenis penawaran': 'Offer type', 'Cari': 'Search',
    'Masuk untuk menyimpan toko favoritmu.': 'Log in to save your favorite shops.', 'Favorit hanya untuk akun customer.': 'Favorites are for customer accounts only.', 'Lihat listing': 'View listings', 'Masuk atau daftar untuk melihat profilmu.': 'Log in or sign up to see your profile.',
    'Dihapus dari favorit.': 'Removed from favorites.', 'Toko ditambahkan ke favorit.': 'Shop added to favorites.', 'Favoritkan toko': 'Favorite this shop',
    'Pembayaran berhasil. Tunjukkan QR saat pickup.': 'Payment successful. Show the QR at pickup.', 'Kamu sudah keluar.': 'You have logged out.', 'Kamu sudah keluar. Kamu masih bisa melihat-lihat tanpa akun.': 'You have logged out. You can still browse without an account.',
    'Terjadi kesalahan.': 'Something went wrong.', 'Sesi akun itu sudah habis. Silakan masuk lagi.': 'That account session has expired. Please log in again.', 'Kata sandi dan ulangi kata sandi tidak sama.': 'Password and repeat password do not match.',
    'Akun admin masuk lewat halaman admin (alamat /admin).': 'Admin accounts log in through the admin page (/admin).', 'Memuat...': 'Loading...',
    'Bahasa': 'Language', 'Pilih bahasa tampilan situs.': 'Choose the display language of the site.', 'Indonesia': 'Indonesian', 'English': 'English',
    // merchant
    'Dashboard merchant': 'Merchant dashboard', 'Untuk merchant': 'For merchants', 'Ubah sisa produksi jadi pemasukan, tanpa ada yang terbuang.': 'Turn leftovers into income, with nothing wasted.',
    'Eman membantu tokomu menjual makanan layak yang tersisa di akhir hari kepada pembeli di sekitarmu, dengan pembayaran di awal dan pengambilan langsung di toko.': 'Eman helps your shop sell good leftover food at the end of the day to buyers nearby, with upfront payment and in-shop pickup.',
    'Toko terverifikasi': 'Shop verified', 'Tokomu sudah disetujui. Listing yang kamu terbitkan tampil ke pembeli.': 'Your shop is approved. Listings you publish are shown to buyers.', 'Tokomu sudah disetujui admin. Listing yang kamu terbitkan sekarang tampil ke pembeli.': 'Your shop is approved by the admin. Listings you publish now appear to buyers.',
    'Buat listing': 'Create listing', 'Cara kerja untuk merchant': 'How it works for merchants', 'Empat langkah sampai pesanan pertama': 'Four steps to your first order', 'Lengkapi profil toko': 'Complete your shop profile',
    'Isi alamat, jam buka, status halal, izin usaha (NIB), foto tampak depan, dan rekening.': 'Fill in your address, opening hours, halal status, business permit (NIB), storefront photo and bank account.',
    'Diperiksa admin': 'Checked by admin', 'Admin memastikan tokomu benar-benar ada sebelum kamu boleh berjualan.': 'An admin makes sure your shop really exists before you may sell.',
    'Terbitkan listing': 'Publish listing', 'Terbitkan Surprise Bag atau produk isi pasti lengkap dengan stok, harga, jam pickup, halal, dan alergen.': 'Publish a Surprise Bag or fixed-content product with stock, price, pickup hours, halal status and allergens.',
    'Layani pickup': 'Handle pickups', 'Pembeli datang saat jendela pickup. Pindai QR atau masukkan kode 6 digit untuk menyerahkan pesanan.': 'Buyers arrive during the pickup window. Scan the QR or enter the 6-digit code to hand over the order.',
    'Kenapa berjualan di Eman?': 'Why sell on Eman?', 'Alat sederhana untuk memanfaatkan sisa produksi dengan aturan yang jelas bagi toko dan pembeli.': 'Simple tools to make use of leftovers, with clear rules for shops and buyers.',
    'Sisa produksi jadi pemasukan': 'Leftovers become income', 'Makanan layak yang biasanya terbuang tetap terjual, tanpa mengubah cara produksimu.': 'Good food that would normally be thrown away still sells, without changing how you produce.',
    'Pembeli bayar di awal': 'Buyers pay upfront', 'Tidak ada reservasi tanpa bayar. Pesanan yang masuk sudah lunas, jadi stokmu tidak tertahan oleh pembeli yang tidak jadi datang.': 'No unpaid reservations. Incoming orders are already paid, so your stock is not held by buyers who do not show up.',
    'Kamu yang mengatur': 'You are in control', 'Tentukan jumlah stok, harga, dan jam pickup sendiri. Stok bisa ditandai habis kapan saja.': 'Set your own stock, price and pickup hours. Stock can be marked sold out at any time.',
    'Pickup tanpa ribet': 'Hassle-free pickup', 'Cukup pindai QR pembeli atau masukkan kode 6 digit. Tidak perlu mengantar.': 'Just scan the buyer\'s QR or enter the 6-digit code. No delivery needed.',
    'Halal dan alergen jelas': 'Clear halal and allergens', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen, sehingga pembeli percaya dan tidak ada salah paham.': 'Every listing must state its halal status and possible allergens, so buyers can trust it and there are no misunderstandings.',
    'Dibantu langsung oleh admin': 'Direct help from admin', 'Ada Chat admin untuk bertanya atau melapor, dan FAQ merchant untuk jawaban cepat.': 'Use Admin chat to ask or report, and the merchant FAQ for quick answers.',
    'Dua jenis listing': 'Two kinds of listing', 'Pilih yang paling cocok untuk produkmu. Keduanya wajib mencantumkan status halal dan alergen.': 'Pick the one that suits your product. Both must state halal status and allergens.',
    'Blind box dari sisa produksi. Kamu menulis daftar kemungkinan isi (boleh hanya 1 jenis), pembeli tahu apa yang mungkin didapat tetapi isi persisnya kejutan. Hindari kata terlalu umum seperti "aneka roti sisa hari ini".': 'A blind box of leftovers. You write the list of possible contents (a single kind is fine); buyers know what they might get but the exact contents are a surprise. Avoid vague wording such as "assorted leftover bread today".',
    'Jual item tertentu dengan harga lebih murah. Tulis setiap item, jumlah, dan harga normalnya. Eman menghitung nilai aslinya otomatis dan harga jualmu tidak boleh melebihi harga normal.': 'Sell specific items at a lower price. Write each item, quantity and normal price. Eman calculates the original value automatically and your price cannot exceed the normal price.',
    'Aturan main yang perlu kamu tahu': 'Rules you should know',
    'Isi listing harus sesuai deskripsi dan tidak menyesatkan. Surprise Bag wajib menyebut daftar kemungkinan isi, produk isi pasti wajib menyebut item dan harga normalnya.': 'Listing contents must match the description and not be misleading. Surprise Bags must list possible contents; fixed-content products must list items and normal prices.',
    'Status halal dan kemungkinan alergen setiap listing harus diisi dengan jujur. Produk non-halal wajib ditandai.': 'The halal status and possible allergens of every listing must be filled in honestly. Non-halal products must be marked.',
    'Makanan harus layak konsumsi, tidak basi atau kedaluwarsa, dan dikemas dengan higienis.': 'Food must be fit to eat, not stale or expired, and hygienically packed.',
    'Pesanan yang sudah dibayar wajib disediakan dan tersedia untuk diambil pembeli.': 'Paid orders must be prepared and available for the buyer to collect.',
    'Data toko dan izin usaha harus benar. Eman dapat meminta bukti tambahan dan menonaktifkan akun yang melanggar.': 'Shop data and business permits must be correct. Eman may request extra proof and deactivate violating accounts.',
    'Pembeli membayar penuh di awal. Tidak ada reservasi, pembatalan, maupun refund. Pesanan yang tidak diambil sampai jendela pickup tutup dinyatakan hangus.': 'Buyers pay in full upfront. There are no reservations, cancellations or refunds. Orders not picked up before the pickup window closes are forfeited.',
    'Pertanyaan yang sering ditanyakan': 'Frequently asked questions', 'Bagaimana cara mulai berjualan di Eman?': 'How do I start selling on Eman?',
    'Daftar sebagai merchant, lalu isi Profil toko (alamat, jam buka, status halal, NIB, link Google Maps, foto tampak depan toko, dan rekening). Setelah dikirim, admin memeriksa datanya. Kamu bisa membuat listing setelah toko disetujui.': 'Sign up as a merchant, then fill in the Shop profile (address, opening hours, halal status, NIB, Google Maps link, storefront photo and bank account). After submitting, an admin checks it. You can create listings once the shop is approved.',
    'Kenapa tokoku masih "Menunggu verifikasi"?': 'Why is my shop still "Awaiting verification"?',
    'Admin memeriksa data dan bukti usaha satu per satu. Selama status ini, listing belum bisa dibuat. Jika terasa terlalu lama atau ada data yang perlu diperbaiki, hubungi admin lewat menu Chat admin.': 'Admins check data and business proof one by one. While in this status you cannot create listings. If it takes too long or data needs fixing, contact the admin via Admin chat.',
    'Apa itu Surprise Bag dan Produk isi pasti?': 'What are a Surprise Bag and a fixed-content product?',
    'Surprise Bag adalah blind box: kamu menyebut jenis makanan yang mungkin didapat pembeli, isi persisnya kejutan. Produk isi pasti menyebut item, jumlah, dan harga normal tiap item, jadi pembeli tahu persis apa yang didapat.': 'A Surprise Bag is a blind box: you name the kinds of food a buyer might get, the exact contents are a surprise. A fixed-content product lists each item, quantity and normal price, so buyers know exactly what they get.',
    'Kenapa listing Surprise Bag-ku ditolak?': 'Why was my Surprise Bag listing rejected?',
    'Kolom kemungkinan isi tidak boleh terlalu umum, misalnya "aneka roti sisa hari ini". Sebutkan jenis makanannya, misalnya "donat gula, roti tawar, croissant". Satu jenis saja boleh, asalkan jelas.': 'The possible contents field must not be too vague, e.g. "assorted leftover bread today". Name the kinds of food, e.g. "sugar donut, white bread, croissant". A single kind is fine as long as it is clear.',
    'Apakah status halal dan alergen wajib diisi?': 'Are halal status and allergens required?',
    'Ya, untuk setiap listing. Pilih Halal atau Non-halal, dan pilih kemungkinan alergen atau "Tidak ada alergen". Informasi harus jujur karena pembeli mengandalkannya.': 'Yes, for every listing. Choose Halal or Non-halal, and choose possible allergens or "No allergens". The information must be honest because buyers rely on it.',
    'Lihat semua FAQ merchant →': 'See all merchant FAQs →', 'Tanya admin lewat chat →': 'Ask the admin via chat →', 'Lihat semua FAQ merchant &rarr;': 'See all merchant FAQs →',
    'Isi profil toko': 'Fill in shop profile', 'Mulai berjualan': 'Start selling', 'Verifikasi pickup': 'Pickup verification', 'Profil toko': 'Shop profile', 'Listing': 'Listing', 'Status': 'Status', 'Harga': 'Price', 'Sisa': 'Left', 'Pickup': 'Pickup',
    'Pindai QR pelanggan lalu konfirmasi. Jika QR gagal, masukkan kode 6 digit secara manual.': 'Scan the customer\'s QR and confirm. If the QR fails, enter the 6-digit code manually.', 'Kode pickup 6 digit (atau isi QR)': '6-digit pickup code (or QR content)', 'Verifikasi': 'Verify',
    'Surprise Bag adalah blind box. Pembeli tahu daftar kemungkinan isinya, tetapi isi persisnya kejutan.': 'A Surprise Bag is a blind box. Buyers know the list of possible contents, but the exact contents are a surprise.',
    'Buat Surprise Bag': 'Create Surprise Bag', 'Buat produk isi pasti': 'Create fixed-content product', 'Judul': 'Title', 'Kemungkinan isi (wajib diisi)': 'Possible contents (required)', 'Contoh yang benar': 'Correct example', 'Tidak diterima': 'Not accepted',
    'donat gula, donat coklat, roti tawar, roti sosis, croissant, roti keju': 'sugar donut, chocolate donut, white bread, sausage bun, croissant, cheese bread', 'aneka roti sisa hari ini': 'assorted leftover bread today',
    'Tulis jenis roti atau makanan yang mungkin didapat pembeli. Jika lebih dari satu, pisahkan dengan koma.': 'Write the kinds of bread or food a buyer might get. If more than one, separate with commas.',
    'Catatan tambahan (opsional)': 'Extra notes (optional)', 'Jumlah stok': 'Stock quantity', 'Harga Eman (Rp)': 'Eman price (Rp)', 'Estimasi nilai asli (Rp)': 'Estimated original value (Rp)', 'Pickup mulai': 'Pickup starts', 'Pickup selesai': 'Pickup ends',
    'Aman dikonsumsi sampai / kedaluwarsa (wajib)': 'Safe to consume until / expiry (required)', 'Pembeli melihat tanggal ini sebagai batas menyimpan dan memakan makanannya. Harus setelah jam pickup selesai.': 'Buyers see this date as the limit for keeping and eating the food. It must be after the pickup end time.',
    'Status halal produk (wajib)': 'Product halal status (required)', 'Kemungkinan alergen (wajib diisi)': 'Possible allergens (required)', 'Catatan alergen (opsional)': 'Allergen notes (optional)',
    'Inventori Surprise Bag': 'Surprise Bag inventory', 'Inventori': 'Inventory', 'Tampil ke pembeli': 'Shown to buyers', 'Atur jadwal': 'Set schedule', 'Tandai habis': 'Mark sold out', 'Tidak tampil': 'Not shown', 'Belum ada listing.': 'No listings yet.', 'Belum ada pesanan.': 'No orders yet.', 'terlambat': 'late',
    'Pickup sudah lewat, tidak tampil': 'Pickup passed, not shown', 'Dinonaktifkan admin': 'Deactivated by admin',
    'Dibuat pagi ini, sebaiknya dikonsumsi hari yang sama': 'Made this morning, best eaten the same day', 'Contoh: diproduksi di dapur yang juga mengolah kacang': 'Example: made in a kitchen that also processes peanuts',
    'Atur jadwal pickup': 'Set pickup schedule', 'Listing hanya tampil ke pembeli selama jam pickup belum lewat dan stok masih ada. Pakai ini untuk menjual ulang listing yang sama hari ini.': 'A listing is only shown to buyers while its pickup time has not passed and stock remains. Use this to resell the same listing today.',
    'Aman dikonsumsi sampai / kedaluwarsa': 'Safe to consume until / expiry', 'Simpan dan tampilkan': 'Save and show',
    'Jadwal disimpan. Listing tampil ke pembeli.': 'Schedule saved. The listing is shown to buyers.', 'Listing diterbitkan.': 'Listing published.',
    'Isi paket (wajib) dan harga normal per item': 'Pack contents (required) and normal price per item', '+ Tambah item': '+ Add item', 'Nama item, mis. Donat gula': 'Item name, e.g. Sugar donut', 'Nama item': 'Item name', 'Harga normal satuan': 'Normal unit price', 'Hapus item': 'Remove item',
    'Produk isi pasti: pembeli tahu item apa saja yang didapat beserta harga normalnya.': 'Fixed-content product: buyers know exactly which items they get and their normal prices.', 'Paket Donat, Salt Bread, dan Roti Tawar': 'Donut, Salt Bread and White Bread Pack',
    'Disimpan di suhu ruang, habiskan hari ini': 'Stored at room temperature, finish today', 'Total harga normal: ': 'Total normal price: ',
    'Daftar atau masuk sebagai merchant.': 'Sign up or log in as a merchant.', 'Daftar merchant': 'Merchant sign up',
    'Data tokomu sedang diperiksa admin. Fitur ini terbuka setelah kamu diverifikasi.': 'Your shop data is being checked by an admin. This feature opens once you are verified.', 'Lengkapi data toko di tab Profil toko dulu.': 'Complete your shop data in the Shop profile tab first.',
    'Langkah pertama:': 'First step:', 'lengkapi data toko dan legalitas. Setelah itu admin memverifikasi, baru kamu bisa membuat listing.': 'complete your shop and legality data. Then an admin verifies it, and only then can you create listings.',
    'Data toko dan legalitas': 'Shop and legality data', 'Tokomu sudah terverifikasi.': 'Your shop is verified.',
    'Jika kamu mengubah data lalu menyimpan, admin akan memverifikasi ulang. Selama menunggu, listing tidak tampil ke pembeli dan kamu belum bisa membuat listing baru. Pesanan yang sudah masuk tetap bisa diproses.': 'If you change data and save, an admin will verify again. While waiting, listings are not shown to buyers and you cannot create new listings. Existing orders can still be processed.',
    'Semua kolom bertanda wajib harus diisi agar admin bisa memeriksa bahwa tokomu benar-benar ada.': 'All fields marked required must be filled so the admin can check that your shop really exists.',
    'Nama usaha (wajib)': 'Business name (required)', 'Kota / kecamatan (wajib)': 'City / district (required)', 'Alamat lengkap toko (wajib)': 'Full shop address (required)', 'Nomor telepon toko (wajib)': 'Shop phone number (required)', 'Nomor WhatsApp (opsional)': 'WhatsApp number (optional)',
    'Hari dan jam buka (wajib)': 'Opening days and hours (required)', 'Semua hari tercentang otomatis. Hilangkan centang pada hari toko tutup, dan atur jam buka per hari.': 'All days are ticked by default. Untick the days your shop is closed and set the opening hours per day.',
    'Buka': 'Open', 'Hari': 'Day', 'Jam buka': 'Opening time', 'Jam tutup': 'Closing time', 'Samakan semua jam dengan hari pertama yang buka': 'Copy the first open day\'s hours to all days',
    'Senin': 'Monday', 'Selasa': 'Tuesday', 'Rabu': 'Wednesday', 'Kamis': 'Thursday', "Jum'at": 'Friday', 'Jumat': 'Friday', 'Sabtu': 'Saturday', 'Minggu': 'Sunday',
    'Status halal toko (wajib)': 'Shop halal status (required)', 'Nomor sertifikat halal (opsional, jika ada)': 'Halal certificate number (optional, if any)', 'Nomor izin usaha / NIB (wajib)': 'Business permit / NIB number (required)', 'Link lokasi Google Maps toko (wajib)': 'Shop Google Maps location link (required)',
    'Bukti usaha': 'Business proof', 'Foto tampak depan toko (wajib)': 'Storefront photo (required)', 'Foto toko dari depan, terlihat papan nama jika ada. Maksimal 3 MB.': 'Photo of the shop from the front, with the signboard visible if any. Max 3 MB.', 'Username Instagram toko (opsional)': 'Shop Instagram username (optional)',
    'Rekening pencairan dana': 'Payout bank account', 'Nama bank (wajib)': 'Bank name (required)', 'Nama pemilik rekening (wajib)': 'Account holder name (required)', 'Nomor rekening (wajib)': 'Account number (required)',
    'Peraturan merchant Eman': 'Eman merchant rules', 'Saya telah membaca dan menyetujui peraturan merchant Eman.': 'I have read and agree to the Eman merchant rules.', 'Baca peraturan merchant dulu': 'Read the merchant rules first', 'Kirim untuk diverifikasi': 'Submit for verification',
    'Sebelum menyimpan, pastikan kamu sudah membaca seluruh peraturan di bawah sampai selesai.': 'Before saving, make sure you have read all the rules below to the end.', 'Perhatian:': 'Note:', 'tokomu sudah terverifikasi. Jika datanya berubah, admin akan memverifikasi ulang dan listing tidak tampil sampai disetujui.': 'your shop is verified. If the data changes, an admin will verify again and listings are not shown until approved.',
    'Gulir sampai bawah untuk melanjutkan.': 'Scroll to the bottom to continue.', 'Sudah dibaca sampai akhir. Centang untuk melanjutkan.': 'Read to the end. Tick to continue.', 'Saya sudah membaca seluruh peraturan dan akan mematuhinya.': 'I have read all the rules and will follow them.',
    'Foto tampak depan toko': 'Storefront photo', 'Konfirmasi peraturan merchant': 'Confirm merchant rules', 'File bukan foto yang valid.': 'The file is not a valid photo.', 'Foto berhasil diupload.': 'Photo uploaded.', 'Sudah diunggah.': 'Already uploaded.', 'Berhasil diunggah.': 'Uploaded.',
    'Alamat, jam buka, izin usaha, halal, dan rekening. Jika tokomu sudah terverifikasi lalu kamu mengubah datanya, admin akan memverifikasi ulang dan listing tidak tampil sampai disetujui.': 'Address, opening hours, business permit, halal status and bank account. If your shop is verified and you change the data, an admin verifies again and listings are hidden until approved.', 'Edit profil toko': 'Edit shop profile',
    'Dokumen tambahan yang diminta admin': 'Extra documents requested by admin', 'Unggah foto atau scan (JPG, PNG, WEBP, maks 3 MB) untuk setiap dokumen, lalu kirim ulang profil di bawah.': 'Upload a photo or scan (JPG, PNG, WEBP, max 3 MB) for each document, then resubmit the profile below.',
    'Pengajuan toko tidak disetujui': 'Shop application not approved', 'Perbaiki profil toko': 'Fix shop profile', 'Admin membutuhkan dokumen tambahan': 'Admin needs extra documents', 'Catatan admin: ': 'Admin note: ', 'Data toko belum lengkap': 'Shop data incomplete', 'Lengkapi profil toko agar admin bisa memeriksanya.': 'Complete your shop profile so the admin can check it.',
    'Menunggu verifikasi admin': 'Awaiting admin verification', 'Data tokomu sedang diperiksa. Kamu belum bisa membuat listing sampai disetujui.': 'Your shop data is being checked. You cannot create listings until approved.',
    'Lengkapi Profil toko lalu kirim untuk diverifikasi. Listing belum bisa dibuat dan belum tampil ke pembeli.': 'Complete the Shop profile and submit for verification. Listings cannot be created and are not shown to buyers yet.',
    'Data tokomu sudah terkirim dan sedang diperiksa. Sampai disetujui, kamu belum bisa membuat listing dan tokomu belum tampil ke pembeli. Ada pertanyaan? Hubungi admin lewat menu Chat admin.': 'Your shop data has been submitted and is being checked. Until approved, you cannot create listings and your shop is not shown to buyers. Questions? Contact the admin via Admin chat.',
    'Tokomu sudah disetujui admin.': 'Your shop is approved by the admin.',
    // chat / support
    'Chat dan aduan ke admin': 'Chat and complaints to admin', 'Tanya soal verifikasi, listing, pesanan, atau laporkan masalah. Admin membalas di sini. Cek juga': 'Ask about verification, listings, orders, or report a problem. The admin replies here. Also check the', 'dulu, mungkin pertanyaanmu sudah terjawab.': 'first, your question may already be answered.',
    'Percakapan kamu': 'Your conversations', 'Balasan baru': 'New reply', 'Belum ada percakapan.': 'No conversations yet.', 'Aduan baru': 'New complaint', 'Pesan': 'Message', 'Kirim ke admin': 'Send to admin', 'Semua percakapan': 'All conversations', 'Balas': 'Reply', 'Kirim': 'Send', 'Tandai selesai': 'Mark resolved',
    'Judul aduan': 'Complaint title', 'Contoh: Verifikasi toko belum selesai': 'Example: Shop verification not finished', 'Jelaskan masalah atau pertanyaanmu selengkap mungkin': 'Describe your problem or question as fully as possible', 'Tulis pesan...': 'Write a message...',
    'Aduan terkirim.': 'Complaint sent.', 'Percakapan ditandai selesai.': 'Conversation marked resolved.', 'Pertanyaan yang sering ditanyakan merchant Eman. Belum menemukan jawabannya?': 'Questions frequently asked by Eman merchants. Cannot find your answer?', 'Tanya admin': 'Ask admin',
    'Pesanan / pickup': 'Orders / pickup', 'Bagaimana cara memverifikasi pesanan saat pembeli datang?': 'How do I verify an order when a buyer arrives?',
    'Buka tab Verifikasi pickup di dashboard. Pindai QR pembeli atau masukkan kode 6 digit yang ditunjukkan pembeli, lalu konfirmasi.': 'Open the Pickup verification tab on the dashboard. Scan the buyer\'s QR or enter the 6-digit code the buyer shows, then confirm.',
    'Bagaimana jika pembeli tidak datang?': 'What if the buyer does not show up?', 'Pembayaran dilakukan di awal. Jika pesanan tidak diambil sampai jendela pickup tutup, pesanan otomatis menjadi no-show dan dana pembeli hangus tanpa pengecualian. Tombol "Saya terlambat" milik pembeli hanya memberi tahu kamu, tidak mengubah aturan ini.': 'Payment is made upfront. If the order is not picked up before the pickup window closes, it automatically becomes a no-show and the buyer\'s money is forfeited without exception. The buyer\'s "I am late" button only notifies you and does not change this rule.',
    'Bagaimana jika stok habis atau saya tidak bisa menyiapkan pesanan?': 'What if stock runs out or I cannot prepare an order?', 'Gunakan tombol "Tandai habis" di Inventori supaya listing tidak lagi dipesan. Pesanan yang sudah dibayar wajib disediakan, jadi pastikan stok yang kamu terbitkan memang tersedia.': 'Use the "Mark sold out" button in Inventory so the listing can no longer be ordered. Paid orders must be fulfilled, so make sure the stock you publish is really available.',
    'Bisakah akun merchant dipakai untuk membeli?': 'Can a merchant account be used to buy?', 'Tidak. Akun merchant hanya untuk berjualan. Untuk membeli, buat akun customer dengan email berbeda. Jika kedua akun sudah pernah masuk di browser yang sama, tombol "Pindah ke akun customer" akan muncul di bagian atas.': 'No. A merchant account is for selling only. To buy, create a customer account with a different email. If both accounts have logged in on the same browser, a "Switch to customer account" button appears at the top.',
    'Bagaimana menghubungi admin?': 'How do I contact the admin?', 'Lewat menu Chat admin: buat aduan baru, pilih kategori, dan tulis pesanmu. Balasan admin muncul di percakapan yang sama, dan menu akan diberi titik kuning kalau ada balasan baru.': 'Via the Admin chat menu: create a new complaint, choose a category and write your message. The admin\'s reply appears in the same conversation, and the menu gets a yellow dot when there is a new reply.',
    'Aman dikonsumsi s/d ': 'Safe to consume until ', 'Pickup ': 'Pickup ', 'Merchant sudah diberi tahu. ': 'The merchant has been notified. ',
    'Belum ada listing tersedia': 'No listings available yet', 'Sekarang kamu masuk sebagai ': 'You are now logged in as ', 'Berhasil masuk sebagai ': 'Logged in as ', 'Jendela pickup tutup dalam 2 jam.': 'Pickup window closes in 2 hours.',
    'Bayar penuh di awal lewat QRIS, transfer bank, atau kartu debit/kredit. Stok langsung terkunci untukmu.': 'Pay in full upfront via QRIS, bank transfer or debit/credit card. Stock is locked for you immediately.',
    'Datang saat jendela pickup dan tunjukkan QR. Jika QR gagal, sebutkan kode 6 digit.': 'Come during the pickup window and show the QR. If the QR fails, say the 6-digit code.',
    'Nikmati makananmu. Pesanan yang tidak diambil sampai jendela tutup tidak dapat dikembalikan.': 'Enjoy your food. Orders not picked up before the window closes cannot be refunded.',
    'Bakery, jajanan pasar, dan lainnya': 'Bakeries, market snacks and more', 'Bakery, kafe, dan toko makanan': 'Bakeries, cafes and food shops', 'Mulai': 'Start',
    // server messages
    'Silakan masuk dulu.': 'Please log in first.', 'Kamu tidak punya akses.': 'You do not have access.', 'Email sudah terdaftar.': 'Email is already registered.', 'Email tidak valid.': 'Invalid email.', 'Kata sandi minimal 8 karakter.': 'Password must be at least 8 characters.',
    'Konfirmasi kata sandi tidak sama.': 'Password confirmation does not match.', 'Kata sandi baru minimal 8 karakter.': 'New password must be at least 8 characters.', 'Konfirmasi kata sandi baru tidak sama.': 'New password confirmation does not match.', 'Kata sandi saat ini salah.': 'Current password is wrong.',
    'Profil disimpan.': 'Profile saved.', 'Email berhasil diganti.': 'Email changed successfully.', 'Email itu sudah dipakai akun lain.': 'That email is already used by another account.', 'Email baru sama dengan email saat ini.': 'The new email is the same as the current email.', 'Email baru tidak valid.': 'The new email is invalid.',
    'Email tidak bisa diganti di sini. Gunakan tombol "Ganti email".': 'Email cannot be changed here. Use the "Change email" button.', 'Kode salah.': 'Wrong code.', 'Kode kedaluwarsa atau belum diminta. Minta kode baru.': 'The code has expired or was not requested. Request a new code.', 'Terlalu banyak salah. Minta kode baru.': 'Too many wrong attempts. Request a new code.',
    'Terlalu banyak permintaan. Coba lagi satu jam lagi.': 'Too many requests. Try again in an hour.', 'Terjadi kesalahan di server.': 'A server error occurred.', 'Data terlalu besar.': 'Data is too large.', 'Format JSON tidak valid.': 'Invalid JSON format.', 'Endpoint tidak ditemukan.': 'Endpoint not found.',
    'Listing tidak ditemukan.': 'Listing not found.', 'Box tidak tersedia.': 'Listing is not available.', 'Stok tidak cukup.': 'Not enough stock.', 'Jam pickup box ini sudah lewat.': 'This listing\'s pickup time has passed.', 'Merchant belum diverifikasi admin.': 'The merchant has not been verified by an admin.', 'Merchant belum melengkapi data toko.': 'The merchant has not completed shop data.',
    'Metode pembayaran tidak didukung.': 'Payment method is not supported.', 'Kode voucher tidak valid.': 'Invalid voucher code.', 'Pesanan tidak ditemukan.': 'Order not found.', 'Pesanan aktif tidak ditemukan.': 'Active order not found.', 'Kode tidak cocok dengan pesanan aktif di toko kamu.': 'The code does not match an active order at your shop.', 'Kirim "token" (hasil scan QR) atau "code" (6 digit).': 'Send "token" (QR scan result) or "code" (6 digits).',
    'Merchant diberi tahu. Pesanan tetap hangus jika lewat jam pickup.': 'The merchant has been notified. The order is still forfeited after the pickup time.', 'Aduan tidak ditemukan.': 'Complaint not found.',
    'Lengkapi data toko dulu di tab "Profil toko".': 'Complete your shop data in the "Shop profile" tab first.', 'Profil merchant tidak ditemukan.': 'Merchant profile not found.', 'Toko tidak ditemukan.': 'Shop not found.', 'Merchant tidak ditemukan.': 'Merchant not found.', 'Data tidak ditemukan.': 'Data not found.',
    'Foto tampak depan toko wajib diupload.': 'Storefront photo is required.', 'Ukuran foto maksimal 3 MB.': 'Photo size is at most 3 MB.', 'File harus berupa foto JPG, PNG, atau WEBP.': 'The file must be a JPG, PNG or WEBP photo.', 'Nomor rekening tidak valid.': 'Invalid account number.',
    'Username Instagram tidak valid (huruf, angka, titik, garis bawah).': 'Invalid Instagram username (letters, numbers, dots, underscores).', 'Pilih minimal satu hari buka.': 'Choose at least one opening day.', 'Status halal toko wajib dipilih.': 'Shop halal status is required.', 'Status halal wajib dipilih.': 'Halal status is required.',
    'Kamu harus menyetujui peraturan merchant Eman.': 'You must agree to the Eman merchant rules.', 'Data terkirim. Admin akan memeriksa sebelum kamu bisa membuat listing.': 'Data submitted. An admin will check it before you can create listings.', 'Tidak ada perubahan data.': 'No changes to the data.',
    'Perubahan tersimpan. Tokomu diverifikasi ulang oleh admin; sampai disetujui, listing tidak tampil ke pembeli.': 'Changes saved. Your shop is being re-verified by an admin; until approved, listings are not shown to buyers.',
    'Pilih kemungkinan alergen, atau "tidak ada alergen".': 'Choose possible allergens, or "no allergens".', 'Isi 1-15 item produk beserta jumlah dan harga normalnya.': 'Fill in 1–15 product items with their quantities and normal prices.', 'Harga Eman tidak boleh lebih besar dari harga normal.': 'Eman price cannot be higher than the normal price.',
    'Sebutkan jenis makanan yang mungkin didapat, dipisah koma jika lebih dari satu. Contoh: donat gula, roti tawar, croissant. Tulisan umum seperti "aneka roti sisa hari ini" tidak diterima.': 'Name the kinds of food a buyer might get, separated by commas if more than one. Example: sugar donut, white bread, croissant. Vague wording such as "assorted leftover bread today" is not accepted.',
    'Batas aman dikonsumsi (kedaluwarsa) wajib diisi agar pembeli tahu sampai kapan makanan bisa disimpan.': 'The consume-by (expiry) date is required so buyers know how long the food can be kept.', 'Batas aman dikonsumsi harus setelah jam akhir pickup.': 'The consume-by date must be after the pickup end time.',
    'Jam akhir pickup harus setelah jam mulai.': 'Pickup end time must be after the start time.', 'Jam akhir pickup sudah lewat. Pilih waktu yang masih akan datang.': 'Pickup end time has passed. Choose a future time.',
    'Listing ini dinonaktifkan admin. Perbaiki sesuai alasannya lalu hubungi admin lewat Chat admin.': 'This listing was deactivated by an admin. Fix it according to the reason, then contact the admin via Admin chat.'
  });

  add({ 'Akunmu sudah aktif.': 'Your account is now active.', 'Akunmu sudah aktif. Lengkapi profil toko agar bisa mulai berjualan.': 'Your account is now active. Complete your shop profile to start selling.', 'Mulai': 'Get started', 'Lanjut': 'Continue', 'Oke': 'OK' });
  add({ 'Contoh: EMAN5': 'Example: EMAN5', 'Cara menerima pesanan': 'How you receive your order', 'Ambil di toko (pickup)': 'Pick up at the shop', 'Tunjukkan QR atau kode 6 digit saat jendela pickup.': 'Show the QR or 6-digit code during the pickup window.', 'Dikirim ke alamatmu': 'Delivered to your address', 'Segera hadir. Saat ini Eman hanya melayani pickup.': 'Coming soon. For now Eman only offers pickup.' });
  add({ 'Data penjualan': 'Sales data', 'Ringkasan semua pesanan yang masuk ke tokomu. Pembeli membayar di awal, jadi pesanan yang tidak diambil tetap menjadi pemasukan.': 'A summary of all orders received by your shop. Buyers pay upfront, so orders that are not picked up still count as income.',
    'Total pemasukan': 'Total income', 'Total pesanan': 'Total orders', 'Porsi terjual': 'Portions sold', 'Sudah diambil': 'Picked up', 'Menunggu diambil': 'Awaiting pickup', 'Tidak diambil (hangus)': 'Not picked up (forfeited)', 'Sisa stok listing aktif': 'Stock left in active listings',
    'Per listing': 'Per listing', '14 hari terakhir': 'Last 14 days', 'Belum ada penjualan.': 'No sales yet.', 'Jenis': 'Type', 'Diambil': 'Picked up', 'Hangus': 'Forfeited', 'Pemasukan': 'Income', 'Tanggal': 'Date',
    'Hapus akun': 'Delete account', 'Hapus akun dan data pribadimu dari Eman. Tindakan ini tidak bisa dibatalkan.': 'Delete your account and personal data from Eman. This cannot be undone.', 'Hapus akun saya': 'Delete my account', 'Hapus akun Eman?': 'Delete your Eman account?',
    'Kenapa kamu ingin menghapus akun? (wajib)': 'Why do you want to delete your account? (required)', 'Saya jarang memakai Eman': 'I rarely use Eman', 'Tidak ada listing yang cocok di sekitarku': 'No suitable listings near me', 'Pembeli atau pesanan terlalu sedikit': 'Too few buyers or orders',
    'Harganya kurang menarik': 'The prices are not attractive', 'Pemasukan dari Eman kurang sebanding': 'Income from Eman is not worth it', 'Saya pindah ke layanan lain': 'I am moving to another service', 'Aplikasinya sulit atau membingungkan': 'The app is hard or confusing to use',
    'Ada masalah dengan pesanan': 'There was a problem with an order', 'Saya khawatir soal privasi data': 'I am worried about data privacy', 'Tokoku tutup atau berhenti berjualan': 'My shop closed or stopped selling', 'Alasan lain': 'Other reason',
    'Ceritakan lebih lanjut (opsional)': 'Tell us more (optional)', 'Apa yang bisa kami perbaiki?': 'What can we improve?', 'Masukkan kata sandi untuk konfirmasi': 'Enter your password to confirm', 'Pilih alasan penghapusan akun.': 'Choose a reason for deleting your account.',
    'Akunmu sudah dihapus. Terima kasih sudah mencoba Eman.': 'Your account has been deleted. Thank you for trying Eman.', 'Kata sandi salah.': 'Wrong password.', 'Ceritakan sedikit alasanmu.': 'Please tell us a little about your reason.',
    'Kamu masih punya pesanan yang belum diambil. Akun bisa dihapus setelah jendela pickup berakhir atau pesanan diambil.': 'You still have orders that have not been picked up. You can delete your account after the pickup window ends or the order is collected.',
    'Masih ada pesanan pembeli yang belum diambil. Layani dulu atau tunggu jendela pickup berakhir, lalu hapus akun.': 'There are still buyer orders waiting for pickup. Fulfil them or wait for the pickup window to end, then delete your account.',
    'Bahasa': 'Language' });
  add({ 'Produk saya': 'My products', 'Buat listing baru': 'Create new listing', 'Listing milik tokomu. Ubah isi, harga, stok, jadwal pickup, atau tanggal kedaluwarsa langsung di sini. Merchant tidak bisa melihat listing toko lain atau membeli.': 'Your shop\'s listings. Edit contents, price, stock, pickup schedule or expiry date right here. Merchants cannot see other shops\' listings or buy.',
    'Tokomu belum terverifikasi, jadi listing belum bisa diubah atau tampil ke pembeli.': 'Your shop is not verified yet, so listings cannot be edited or shown to buyers.', 'Sedang dijual': 'On sale', 'Tidak tampil ke pembeli': 'Not shown to buyers', 'Belum ada listing': 'No listings yet', 'Buat Surprise Bag atau produk isi pasti pertamamu.': 'Create your first Surprise Bag or fixed-content product.',
    'Ubah': 'Edit', 'Sembunyikan': 'Hide', 'Tampilkan': 'Show', 'Disembunyikan': 'Hidden', 'Ditandai habis.': 'Marked sold out.', 'Listing ditampilkan.': 'Listing is now shown.', 'Listing disembunyikan.': 'Listing is now hidden.', 'Listing diperbarui.': 'Listing updated.', 'Ubah Surprise Bag': 'Edit Surprise Bag', 'Ubah produk isi pasti': 'Edit fixed-content product', 'Simpan perubahan': 'Save changes', 'Alasan admin:': 'Admin reason:',
    'Syarat dan ketentuan listing': 'Listing terms and conditions', 'Sebelum menerbitkan, baca syarat dan ketentuan listing di bawah sampai selesai dan pastikan listingmu sudah sesuai.': 'Before publishing, read the listing terms and conditions below to the end and make sure your listing complies.', 'Saya menyatakan listing ini sudah sesuai dengan peraturan Eman.': 'I declare that this listing complies with Eman\'s rules.',
    'Listing ini adalah makanan sisa produksi yang masih layak, dan isinya sesuai dengan judul dan deskripsi yang kamu tulis. Tidak boleh ada informasi yang menyesatkan.': 'This listing is leftover production food that is still good, and its contents match the title and description you wrote. There must be no misleading information.',
    'Surprise Bag wajib menyebut daftar kemungkinan isi yang spesifik. Produk isi pasti wajib menyebut item, jumlah, dan harga normal yang benar.': 'A Surprise Bag must list specific possible contents. A fixed-content product must state the correct items, quantities and normal prices.',
    'Status halal dan kemungkinan alergen sudah diisi dengan jujur. Produk non-halal sudah ditandai sebagai Non-halal.': 'The halal status and possible allergens have been filled in honestly. Non-halal products are marked Non-halal.',
    'Tanggal aman dikonsumsi (kedaluwarsa) sudah benar. Makanan tidak basi, tidak kedaluwarsa, dan dikemas dengan higienis.': 'The consume-by (expiry) date is correct. The food is not stale or expired and is hygienically packed.',
    'Harga Eman tidak melebihi harga normal, dan stok yang diterbitkan memang tersedia.': 'The Eman price does not exceed the normal price, and the published stock is really available.',
    'Pembeli membayar penuh di awal. Pesanan yang sudah dibayar wajib disediakan dan bisa diambil saat jendela pickup. Tidak ada reservasi, pembatalan, atau refund.': 'Buyers pay in full upfront. Paid orders must be prepared and collectable during the pickup window. No reservations, cancellations or refunds.',
    'Pesanan yang tidak diambil sampai jendela pickup tutup dinyatakan hangus. Tidak ada denda tambahan untuk pembeli.': 'Orders not picked up before the pickup window closes are forfeited. There are no extra fines for buyers.',
    'Eman dapat menonaktifkan listing yang tidak sesuai peraturan, dan admin akan menyampaikan alasannya lewat Chat admin.': 'Eman may deactivate listings that violate the rules, and the admin will explain the reason via Admin chat.',
    'Terbitkan listing': 'Publish listing', 'Belum ada listing tersedia dari toko ini.': 'No listings available from this shop yet.', 'Baca dan setujui syarat dan ketentuan listing sebelum menerbitkan.': 'Read and agree to the listing terms and conditions before publishing.', 'Disembunyikan dari pembeli': 'Hidden from buyers' });

  // pola untuk teks yang berisi angka / nama
  var P = [
    [/^(\d+) m dari kamu$/, '$1 m from you'], [/^([\d.,]+) km dari kamu$/, '$1 km from you'],
    [/^sisa (\d+)$/, '$1 left'], [/^Sisa (\d+)$/, '$1 left'], [/^Hemat (Rp[\d.]+) dibanding membeli satuan\.$/, 'Save $1 compared with buying separately.'],
    [/^Pickup (\d{2}[.:]\d{2}\s*[–-]\s*\d{2}[.:]\d{2})$/, 'Pickup $1'], [/^Jendela pickup (.+?) · tutup dalam (\d+) menit$/, 'Pickup window $1 · closes in $2 min'],
    [/^Jendela pickup (.+?) · tutup dalam (\d+) jam$/, 'Pickup window $1 · closes in $2 h'], [/^Jendela pickup tutup dalam (\d+) (jam|menit)\.$/, function (m, n, u) { return 'Pickup window closes in ' + n + (u === 'jam' ? ' hours.' : ' minutes.'); }],
    [/^Jendela pickup (.+)$/, 'Pickup window $1'], [/^(\d+) total$/, '$1 total'], [/^(\d+) sudah diambil$/, '$1 picked up'], [/^(\d+) menunggu diambil$/, '$1 awaiting pickup'], [/^(\d+) hangus$/, '$1 forfeited'],
    [/^Jumlah \(maks (\d+)\)$/, 'Quantity (max $1)'], [/^Berhasil masuk sebagai (.+?)\.?$/, 'Logged in as $1.'], [/^Sekarang kamu masuk sebagai (.+?)\.?$/, 'You are now logged in as $1.'],
    [/^Lokasi: (.+)$/, 'Location: $1'], [/^Total harga normal: (.+)$/, 'Total normal price: $1'], [/^Aman dikonsumsi s\/d (.+)$/, 'Safe to consume until $1'], [/^Aman dikonsumsi sampai (.+)$/, 'Safe to consume until $1'],
    [/^Catatan admin: (.+)$/, 'Admin note: $1'], [/^Rp([\d.]+) \(Sudah dibayar\)$/, 'Rp$1 (Paid)'], [/^Halo, (.+?)\.?$/, 'Hello, $1.'], [/^Selamat datang, (.+?)!?$/, 'Welcome, $1!'],
    [/^Akunmu aktif\.?$/, 'Your account is active.'], [/^Akunmu sudah aktif\.?$/, 'Your account is now active.'], [/^(\d+) \/ (\d+)$/, '$1 / $2'], [/^Stok: (\d+)$/, 'Stock: $1'],
    [/^Hemat (\d+)%$/, 'Save $1%'], [/^(\d+)% off$/, '$1% off'], [/^Kode (\d{6})$/, 'Code $1']
  ];
  var WORDS = [['Sudah dibayar', 'Paid'], ['Siap diambil', 'Ready for pickup'], ['Sudah diambil', 'Picked up'], ['Diambil', 'Picked up'], ['Hangus', 'Forfeited'], ['hangus', 'forfeited'], ['No-show', 'No-show'], ['Dibatalkan', 'Cancelled']];

  function tr(s) {
    if (!s) return s;
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); var lead = m[1], core = m[2].replace(/\s+/g, ' '), trail = m[3];
    if (!core) return s;
    var out = lookup(core);
    return out === null ? s : lead + out + trail;
  }
  function lookup(core) {
    if (Object.prototype.hasOwnProperty.call(D, core)) return D[core];
    for (var i = 0; i < P.length; i++) { if (P[i][0].test(core)) return core.replace(P[i][0], P[i][1]); }
    if (core.indexOf(' · ') > 0) { // "Judul · Rp22.000 · Sudah dibayar"
      var parts = core.split(' · '), changed = false;
      var res = parts.map(function (x) { var o = lookup(x); if (o !== null) { changed = true; return o; } return x; });
      for (var j = 0; j < res.length; j++) for (var w = 0; w < WORDS.length; w++) if (res[j] === WORDS[w][0]) { res[j] = WORDS[w][1]; changed = true; }
      if (changed) return res.join(' · ');
    }
    var mm = core.match(/^(.*?)\s*(×|x)\s*(\d+)\s*$/); // "Paket × 1"
    if (mm) { var base = lookup(mm[1]); if (base !== null) return base + ' ' + mm[2] + ' ' + mm[3]; }
    return null;
  }
  window.t = tr;

  var ORIG = new WeakMap(), AORIG = new WeakMap(), busy = false, ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function doText(n) {
    var v = n.nodeValue; if (!v || !v.trim()) return;
    var o = ORIG.get(n);
    if (o !== undefined && v === o.en) return; // sudah diterjemahkan
    var out = tr(v);
    if (out !== v) { ORIG.set(n, { id: v, en: out }); n.nodeValue = out; }
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i]; if (!el.hasAttribute || !el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), out = tr(v);
      if (out !== v) el.setAttribute(a, out);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!/^(SCRIPT|STYLE)$/.test(root.parentNode && root.parentNode.nodeName)) doText(root); return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(root.nodeName)) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) doText(n); }
      else if (!/^(SCRIPT|STYLE)$/.test(n.nodeName)) doAttrs(n);
    }
  }
  var mo = new MutationObserver(function (list) {
    if (busy) return; busy = true;
    try {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') doAttrs(r.target);
      }
    } finally { busy = false; }
  });
  function start() {
    walk(document.body);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  // judul tab
  try { var tt = tr(document.title); if (tt !== document.title) document.title = tt; } catch (e) {}
})();
