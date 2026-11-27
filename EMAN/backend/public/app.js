/* Eman frontend (tanpa framework). Semua data lewat API backend yang sama. */
const $ = (s) => document.querySelector(s);
const app = $('#app');
const LOC = () => (window.__lang === 'en' ? 'en-GB' : 'id-ID');
const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
const dt = (iso) => (iso ? new Date(iso).toLocaleString(LOC(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(/:/g, '.') : '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hm = (iso) => new Date(iso).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
const CAT = { bakery: 'Bakery', jajanan_pasar: 'Jajanan pasar', lainnya: 'Lainnya' };
const KIND = { surprise: 'Surprise Bag', fixed: 'Produk isi pasti' };
const HALAL_FULL = { halal: 'Halal', non_halal: 'Non-halal' };
const HALAL_SHORT = HALAL_FULL;
const ALG = { gluten: 'Gluten (gandum)', telur: 'Telur', susu: 'Susu', kacang: 'Kacang', kedelai: 'Kedelai', seafood: 'Seafood', wijen: 'Wijen', tidak_ada: 'Tidak ada alergen' };
const DAYFULL = { senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu' };
const DAYS = [['senin', 'Sen'], ['selasa', 'Sel'], ['rabu', 'Rab'], ['kamis', 'Kam'], ['jumat', 'Jum'], ['sabtu', 'Sab'], ['minggu', 'Min']];

// ---------- foto sementara ----------
// Urutan: Unsplash -> loremflickr -> picsum. Jika satu gagal, otomatis coba berikutnya.
const POOL = ['photo-1509440159596-0249088772ff', 'photo-1555507036-ab1f4038808a', 'photo-1551024601-bec78aea704b', 'photo-1578985545062-69928b1d9587', 'photo-1565958011703-44f9829ba187', 'photo-1517433670267-08bbd4be890f'];
window.imgNext = (el) => {
  const rest = (el.dataset.fb || '').split('|').filter(Boolean); const nx = rest.shift();
  if (nx) { el.dataset.fb = rest.join('|'); el.src = nx; } else el.remove();
};
function img(n, w, h, kw = 'bakery,bread', style = '') {
  const first = `https://images.unsplash.com/${POOL[n % POOL.length]}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;
  const fb = `https://loremflickr.com/${w}/${h}/${kw}?lock=${n}|https://picsum.photos/seed/eman${n}/${w}/${h}`;
  return `<img src="${first}" data-fb="${fb}" alt="" loading="lazy" onerror="imgNext(this)" style="${style}">`;
}

// ---------- sesi ----------
const S = { token: null, user: null, merchant: null, favs: new Set() };
try { S.token = localStorage.getItem('eman_token'); } catch {}

async function api(path, opt = {}) {
  const res = await fetch('/api' + path, {
    method: opt.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
    body: opt.body ? JSON.stringify(opt.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && S.token) setSession(null);
    throw new Error(data.error || 'Terjadi kesalahan.');
  }
  return data;
}
// Sesi per peran disimpan di browser supaya merchant bisa pindah ke akun customer miliknya (dan sebaliknya) tanpa login ulang.
const SESS_KEY = 'eman_sessions';
const sessions = () => { try { return JSON.parse(localStorage.getItem(SESS_KEY) || '{}'); } catch { return {}; } };
const saveSessions = (o) => { try { localStorage.setItem(SESS_KEY, JSON.stringify(o)); } catch {} };
function remember() { if (S.user && S.token && S.user.role !== 'admin') { const o = sessions(); o[S.user.role] = { token: S.token, name: S.user.name }; saveSessions(o); } }
async function switchTo(role) {
  const sv = sessions()[role]; if (!sv) return false;
  setSession(sv.token); await loadMe();
  if (!S.user) { const o = sessions(); delete o[role]; saveSessions(o); toast('Sesi akun itu sudah habis. Silakan masuk lagi.'); route(); return false; }
  toast('Sekarang kamu masuk sebagai ' + S.user.name + '.'); route(); return true;
}
function setSession(token) {
  S.token = token; if (!token) { S.user = null; S.merchant = null; S.favs = new Set(); }
  try { token ? localStorage.setItem('eman_token', token) : localStorage.removeItem('eman_token'); } catch {}
}
async function loadMe() {
  if (!S.token) return;
  try { const d = await api('/auth/me'); S.user = d.user; S.merchant = d.merchant; remember();
    S.favs = new Set(d.user.role === 'customer' ? (await api('/favorites/ids')).ids : []); } catch { setSession(null); saveSessions({}); }
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 4000);
}
const go = (h) => { location.hash = h; };
const isCustomer = () => S.user && S.user.role === 'customer';

// ---------- kolom kata sandi dengan ikon mata ----------
const EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.1 18.1 0 0 1 5.1-5.9M9.9 4.2A9.7 9.7 0 0 1 12 4c6.4 0 10 7 10 7a18.2 18.2 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/></svg>';
const pwField = (id, label, ac) => `<label for="${id}">${label}</label><div class="pw"><input id="${id}" type="password" autocomplete="${ac}"><button type="button" class="eye" data-eye="${id}" aria-label="Tampilkan kata sandi" aria-pressed="false">${EYE}</button></div>`;
function bindEyes(root) {
  root.querySelectorAll('[data-eye]').forEach((b) => (b.onclick = () => {
    const inp = $('#' + b.dataset.eye); const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_OFF : EYE;
    b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  }));
}

// ---------- navbar ----------
function renderNav() {
  { const fm = $('#f-merchant'); if (fm) fm.hidden = !!(S.user && S.user.role === 'merchant'); }
  const r = location.hash.slice(1) || '/';
  const on = (p) => (r === p || (p !== '/' && r.startsWith(p)) ? 'on' : '');
  const u = S.user; const other = u && u.role === 'merchant' ? 'customer' : 'merchant';
  const canSwitch = false; // tidak ada pindah akun: merchant dan customer terpisah
  $('#nav').innerHTML = `
    <a class="brand" href="#/">eman</a>
    <nav class="links" aria-label="Menu utama">
      ${u && u.role === 'merchant' ? `<a class="l ${on('/products')}" href="#/products">Produk saya</a>` : `<a class="l ${on('/discover')}" href="#/discover">Jelajahi</a>`}
      ${!u || u.role === 'customer' ? [['/orders', L('Pesanan', 'Orders')], ['/favorites', L('Favorit', 'Favorites')], ...(u ? [['/impact', L('Dampak', 'Impact')]] : []), ['/profile', L('Profil', 'Profile')]].map((t) => `<a class="l ${on(t[0])}" href="#${t[0]}">${t[1]}</a>`).join('') : ''}
      ${u && u.role === 'merchant' ? `<a class="l ${on('/merchant')}" href="#/merchant">Dashboard merchant</a><a class="l ${on('/support')}" href="#/support">Chat admin<span class="dot" id="sup-dot" hidden></span></a><a class="l ${on('/faq-merchant')}" href="#/faq-merchant">FAQ merchant</a>` : ''}
    </nav>
    <div class="row">${u && u.role === 'customer' ? `<a class="iconl ${on('/support')}" href="#/support" aria-label="${L('Bantuan', 'Help')}" title="${L('Bantuan dan komplain', 'Help and complaints')}">&#10067;<span class="nb" id="sup-dot" hidden>!</span></a>` : ''}${u && u.role === 'customer' ? `<a class="iconl ${on('/cart')}" href="#/cart" aria-label="${L('Keranjang', 'Cart')}">&#128722;<span class="nb" id="cart-n" hidden>0</span></a>` : ''}${u && u.role === 'customer' ? `<a class="iconl ${on('/notifications')}" href="#/notifications" aria-label="${L('Notifikasi', 'Notifications')}">&#128276;<span class="nb" id="bell-n" ${S.unread ? '' : 'hidden'}>${S.unread || 0}</span></a>` : ''}${u
      ? `<a href="#/profile" class="who" title="Edit profil"><b>${esc(u.name)}</b></a> <span class="tag">${esc(u.role)}</span>${canSwitch ? `<button class="btn" id="switch">Pindah ke akun ${other}</button>` : ''}<button class="btn" id="logout">Keluar</button>`
      : `<button class="btn" id="login">Masuk</button><button class="btn fill" id="signup">Daftar</button>`}</div>`;
  cartBadge();
  if (u && u.role === 'customer') startNotifPoll(); else stopNotifPoll();
  if (u) {
    $('#logout').onclick = () => confirmLogout(() => { setSession(null); saveSessions({}); toast('Kamu sudah keluar. Kamu masih bisa melihat-lihat tanpa akun.'); if ((location.hash || '#/') === '#/') route(); else location.hash = '#/'; });
    if (canSwitch) $('#switch').onclick = () => switchTo(other);
    if (u.role === 'merchant' || u.role === 'customer') api('/support/unread').then((d) => { const e = $('#sup-dot'); if (e) e.hidden = !d.unread; }).catch(() => {});
  } else { $('#login').onclick = () => authModal('login'); $('#signup').onclick = () => authModal('signup'); }
}

// ---------- modal masuk / daftar ----------
function authModal(mode = 'login', after, initialRole = 'customer') {
  const m = $('#modal'); let role = initialRole; let vals = {};
  const snap = () => { m.querySelectorAll('#af input, #af select, #af textarea').forEach((e) => (vals[e.id] = e.type === 'checkbox' ? e.checked : e.value)); };
  const draw = (err = '') => {
    snap();
    const su = mode === 'signup';
    m.hidden = false;
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${su ? 'Daftar' : 'Masuk'}">
      <button class="x" aria-label="Tutup" id="close">&times;</button>
      <h2>${su ? 'Buat akun Eman' : 'Masuk ke Eman'}</h2>
      <p class="muted">Belum mau daftar? Kamu tetap bisa melihat semua halaman. Akun hanya dibutuhkan saat membeli.</p>
      <div class="seg"><button type="button" data-m="login" class="${su ? '' : 'on'}">Masuk</button><button type="button" data-m="signup" class="${su ? 'on' : ''}">Daftar</button></div>
      <form id="af" novalidate>
        ${su ? `<div class="seg"><button type="button" data-r="customer" class="${role === 'customer' ? 'on' : ''}">Customer</button><button type="button" data-r="merchant" class="${role === 'merchant' ? 'on' : ''}">Merchant</button></div>
        <label for="f-name">${role === 'merchant' ? 'Nama penanggung jawab' : 'Nama lengkap'}</label><input id="f-name" autocomplete="name">` : ''}
        <label for="f-email">Email</label><input id="f-email" type="email" autocomplete="email">
        ${pwField('f-pass', 'Kata sandi', su ? 'new-password' : 'current-password')}
        ${su ? '<span class="muted">Minimal 8 karakter.</span>' + pwField('f-pass2', 'Ulangi kata sandi', 'new-password') : ''}
        ${su && role === 'merchant' ? `<label for="f-shop">Nama usaha</label><input id="f-shop">
          <div class="notice" style="margin-top:12px">Setelah mendaftar, kamu akan mengisi data toko lengkap (alamat, jam buka, izin usaha, status halal). Listing baru bisa dibuat setelah admin memverifikasi.</div>` : ''}
        ${su ? '<label style="display:flex;gap:8px;align-items:flex-start;font-weight:400"><input type="checkbox" id="f-agree" style="width:20px;min-height:20px;margin-top:3px">Saya setuju dengan syarat dan ketentuan serta kebijakan privasi Eman.</label>' : ''}
        ${err ? `<div class="err" role="alert">${esc(err)}</div>` : ''}
        <button class="btn fill big" style="width:100%;margin-top:14px" type="submit">${su ? 'Buat akun' : 'Masuk'}</button>
      </form></div>`;
    Object.entries(vals).forEach(([id, v]) => { const e = $('#' + id); if (!e) return; if (e.type === 'checkbox') e.checked = v; else { e.value = v; if (e.classList.contains('wrapin')) e.dispatchEvent(new Event('input', { bubbles: true })); } });
    bindEyes(m);
    $('#close').onclick = close;
    m.onclick = (e) => { if (e.target === m) close(); };
    m.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { mode = b.dataset.m; draw(); }));
    m.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { role = b.dataset.r; draw(); }));
    $('#af').onsubmit = async (e) => {
      e.preventDefault();
      const v = (id) => ($(id) ? $(id).value.trim() : '');
      try {
        if (su) {
          if ($('#f-pass').value !== $('#f-pass2').value) throw new Error('Kata sandi dan ulangi kata sandi tidak sama.');
          if (!$('#f-agree').checked) throw new Error('Centang persetujuan syarat dan ketentuan.');
        }
        const body = su
          ? { name: v('#f-name'), email: v('#f-email'), password: $('#f-pass').value, password_confirm: $('#f-pass2').value, role, shop_name: v('#f-shop') }
          : { email: v('#f-email'), password: $('#f-pass').value };
        const d = await api(su ? '/auth/register' : '/auth/login', { method: 'POST', body });
        if (d.user.role === 'admin') throw new Error('Akun admin masuk lewat halaman admin (alamat /admin).');
        setSession(d.token); await loadMe(); close();
        if (su) welcome(d.user); else toast('Berhasil masuk sebagai ' + d.user.name + '.');
        if (su && !after) go('/'); // setelah daftar: ke landing page sesuai peran (merchant / customer)
        route(); if (after) after();
      } catch (er) { draw(er.message); }
    };
  };
  const close = () => { m.hidden = true; m.innerHTML = ''; };
  draw();
}

// Popup sambutan: tampil sekali setelah daftar (bukan tulisan permanen di halaman).
function welcome(u) {
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="text-align:center"><div style="width:64px;height:64px;border-radius:50%;background:var(--gold);color:var(--ink);display:flex;align-items:center;justify-content:center;font-size:32px;margin:0 auto 12px">&#10003;</div>
    <h2>Selamat datang, ${esc(u.name)}</h2><p class="muted">Akunmu sudah aktif.${u.role === 'merchant' ? ' Lengkapi profil toko agar bisa mulai berjualan.' : ''}</p><button class="btn fill big" id="wl-ok" style="width:100%;margin-top:8px">Mulai</button></div>`;
  const c = () => { m.hidden = true; m.innerHTML = ''; if (u.role === 'customer') locationDialog({ title: L('Di mana kamu mencari makanan?', 'Where are you looking for food?'), skippable: true }); };
  $('#wl-ok').onclick = c; m.onclick = (e) => { if (e.target === m) c(); };
}
// Hapus akun: tanyakan alasan lalu hapus data
function deleteAccountDialog() {
  const isM = S.user.role === 'merchant';
  const R = [['jarang_dipakai', 'Saya jarang memakai Eman'], [isM ? 'tidak_ada_listing' : 'tidak_ada_listing', isM ? 'Pembeli atau pesanan terlalu sedikit' : 'Tidak ada listing yang cocok di sekitarku'], ['harga_kurang', isM ? 'Pemasukan dari Eman kurang sebanding' : 'Harganya kurang menarik'], ['pindah_layanan', 'Saya pindah ke layanan lain'],
    ['sulit_dipakai', 'Aplikasinya sulit atau membingungkan'], ['masalah_pesanan', 'Ada masalah dengan pesanan'], ['privasi', 'Saya khawatir soal privasi data']].concat(isM ? [['toko_tutup', 'Tokoku tutup atau berhenti berjualan']] : []).concat([['lainnya', 'Alasan lain']]);
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<form class="modal" id="dform" novalidate role="dialog" aria-modal="true" style="max-width:520px;max-height:90vh;overflow:auto"><h2>Hapus akun Eman?</h2>
    <p class="muted" style="margin-top:0">Data pribadimu dihapus${isM ? ', listing dinonaktifkan, dan data toko dihapus' : ''}. Riwayat pesanan tetap ada tanpa namamu. Ceritakan alasanmu supaya Eman bisa jadi lebih baik.</p>
    <fieldset class="fs" style="margin:0 0 10px"><legend>Kenapa kamu ingin menghapus akun? (wajib)</legend>${R.map((r) => `<label class="chk" style="display:flex;margin:4px 0"><input type="radio" name="dr" value="${r[0]}"> ${r[1]}</label>`).join('')}</fieldset>
    <label for="dd">Ceritakan lebih lanjut (opsional)</label><textarea id="dd" rows="2" class="auto" placeholder="Apa yang bisa kami perbaiki?"></textarea>
    <label for="dp">Masukkan kata sandi untuk konfirmasi</label><input id="dp" type="password" autocomplete="current-password">
    <div class="err" id="derr" role="alert"></div>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn" id="d-no">Batal</button><button class="btn danger fill" id="d-yes">Hapus akun saya</button></div></form>`;
  const c = () => { m.hidden = true; m.innerHTML = ''; };
  $('#d-no').onclick = c; m.onclick = (e) => { if (e.target === m) c(); };
  $('#dform').onsubmit = async (e) => {
    e.preventDefault(); const r = document.querySelector('input[name=dr]:checked');
    if (!r) { $('#derr').textContent = 'Pilih alasan penghapusan akun.'; return; }
    try { await api('/auth/delete-account', { method: 'POST', body: { reason: r.value, detail: $('#dd').value, password: $('#dp').value } });
      c(); setSession(null); saveSessions({}); location.hash = '#/'; toast('Akunmu sudah dihapus. Terima kasih sudah mencoba Eman.'); route();
    } catch (er) { $('#derr').textContent = er.message; }
  };
}
// Konfirmasi sebelum keluar akun
function confirmLogout(onYes) {
  const m = $('#modal'); m.hidden = false;
  m.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true"><h2>Keluar dari akun?</h2><p class="muted">Apakah kamu yakin ingin keluar?</p>
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" id="lo-no">Batal</button><button class="btn fill" id="lo-yes">Ya, keluar</button></div></div>`;
  const c = () => { m.hidden = true; m.innerHTML = ''; };
  $('#lo-no').onclick = c; m.onclick = (e) => { if (e.target === m) c(); }; $('#lo-yes').onclick = () => { c(); onYes(); };
  $('#lo-no').focus();
}

// ---------- komponen ----------
const heart = (mid) => (S.user && S.user.role === 'merchant' ? '' : `<span class="fav ${S.favs.has(mid) ? 'on' : ''}" role="button" tabindex="0" data-fav="${mid}" aria-label="Favoritkan toko">${S.favs.has(mid) ? '&#9829;' : '&#9825;'}</span>`);
async function toggleFav(mid) {
  if (!S.user) return authModal('login', async () => { if (S.user && S.user.role === 'customer' && !S.favs.has(mid)) await toggleFav(mid); });
  if (S.user.role !== 'customer') return toast('Favorit hanya untuk akun customer.');
  const on = S.favs.has(mid);
  try { await api('/favorites/' + mid, { method: on ? 'DELETE' : 'PUT' }); } catch (e) { return toast(e.message); }
  on ? S.favs.delete(mid) : S.favs.add(mid);
  document.querySelectorAll(`[data-fav="${mid}"]`).forEach((e) => { e.classList.toggle('on', !on); e.innerHTML = on ? '&#9825;' : '&#9829;'; });
  toast(on ? 'Dihapus dari favorit.' : 'Toko ditambahkan ke favorit.');
}
document.addEventListener('click', (e) => { const f = e.target.closest('[data-fav]'); if (f) { e.preventDefault(); e.stopPropagation(); toggleFav(+f.dataset.fav); } }, true);
const endingSoon = (b) => b.status === 'available' && new Date(b.pickup_end) - Date.now() < 2 * 3600e3;
const OFFTXT = { ended: 'Pickup sudah berakhir', sold_out: 'Stok habis', verifying: 'Toko sedang ditinjau admin' };
function boxCard(b, mine) {
  const off = b.status && b.status !== 'available' || (mine && !b.active);
  const tag = mine ? 'div' : 'a';
  return `<${tag} class="card ${off ? 'off' : ''}" ${mine ? '' : `href="#/box/${b.id}"`}>
    <div class="thumb" aria-hidden="true">${img(b.id, 520, 300, 'bakery,bread')}
      <span class="badge">${KIND[b.kind]}</span>${off ? `<span class="offtag">${mine && !b.active ? (b.disabled_reason ? 'Dinonaktifkan admin' : 'Disembunyikan') : OFFTXT[b.status]}</span>` : ''}${endingSoon(b) ? '<span class="badge soon">Segera berakhir</span>' : ''}${heart(b.merchant_id)}</div>
    <div class="row" style="justify-content:space-between"><b>${esc(b.shop_name)}</b><span class="pill ${b.stock <= 2 ? 'bad' : ''}">${b.stock <= 0 ? 'habis' : 'sisa ' + b.stock}</span></div>
    <span class="muted">${esc(b.title)} &middot; ${CAT[b.category] || ''}</span>
    ${b.shop_reviews || b.distance_km != null ? `<span class="muted">${ratingLine(b.shop_rating, b.shop_reviews)}${b.shop_reviews && b.distance_km != null ? ' &middot; ' : ''}${b.distance_km != null ? '&#128205; ' + (b.distance_km < 1 ? '<1' : b.distance_km) + ' km' : ''}</span>` : ''}
    <div><span class="price">${rp(b.price)}</span><span class="old">${rp(b.original_value)}</span></div>
    <div class="row" style="gap:6px"><span class="pill ${b.halal_status === 'non_halal' ? 'bad' : 'ok'}">${HALAL_SHORT[b.halal_status] || 'Halal belum diisi'}</span><span class="muted">Pickup ${hm(b.pickup_start)}&ndash;${hm(b.pickup_end)}</span></div>
    <span class="muted" style="font-size:13px">${b.expires_at ? 'Aman dikonsumsi s/d ' + dt(b.expires_at) : 'Batas konsumsi belum dicantumkan'}</span>${mine ? `${b.disabled_reason ? `<div class="notice" style="font-size:13px"><b>Alasan admin:</b> ${esc(b.disabled_reason)}</div>` : ''}<div class="row" style="gap:8px;margin-top:4px"><button class="btn fill" data-edit="${b.id}">Ubah</button>${b.stock > 0 && b.active ? `<button class="btn" data-soldout="${b.id}">Tandai habis</button>` : ''}${!b.disabled_reason ? `<button class="btn" data-toggle="${b.id}" data-on="${b.active ? 0 : 1}">${b.active ? 'Sembunyikan' : 'Tampilkan'}</button>` : ''}</div>` : ''}</${tag}>`;
}
// Layar "Memuat..." hanya tampil saat pindah halaman. Saat ganti tab/filter di halaman yang sama,
// isi lama tetap tampil sampai data baru siap, jadi tidak berkedip.
const loading = () => { if (app.dataset.painted === app.dataset.page) return; app.innerHTML = '<div class="wrap"><p class="empty ld">Memuat...</p></div>'; };
new MutationObserver(() => { if (!app.querySelector('.ld')) app.dataset.painted = app.dataset.page; }).observe(app, { childList: true });
const fail = (e) => (app.innerHTML = `<div class="wrap"><p class="empty err">${esc(e.message)}</p></div>`);

// ---------- halaman ----------
// ---------- landing page khusus merchant ----------
function pageMerchantLanding() {
  const m = S.merchant || {};
  const ready = !!m.onboarded, ok = ready && !!m.verified;
  const rs = m.review_status;
  const st = ready && !ok && rs === 'rejected' ? ['bad', 'Pengajuan toko tidak disetujui', 'Alasan admin: ' + esc(m.review_note || '-'), 'Perbaiki profil toko', 'profile']
    : ready && !ok && rs === 'needs_docs' ? ['bad', 'Admin membutuhkan dokumen tambahan', 'Catatan admin: ' + esc(m.review_note || '-'), 'Unggah dokumen', 'profile']
    : !ready ? ['bad', 'Data toko belum lengkap', 'Lengkapi profil toko agar admin bisa memeriksanya.', 'Lengkapi profil toko', 'profile']
    : !ok ? ['wait', 'Menunggu verifikasi admin', 'Data tokomu sedang diperiksa. Kamu belum bisa membuat listing sampai disetujui.', 'Lihat status', 'profile']
    : ['ok', 'Toko terverifikasi', 'Tokomu sudah disetujui. Listing yang kamu terbitkan tampil ke pembeli.', 'Buat listing', 'surprise'];
  const now = !ready || (!ok && (rs === 'rejected' || rs === 'needs_docs')) ? 0 : ok ? 3 : 1;
  const steps = [['Lengkapi profil toko', 'Isi alamat, jam buka, status halal, izin usaha (NIB), foto tampak depan, dan rekening.'], ['Diperiksa admin', 'Admin memastikan tokomu benar-benar ada sebelum kamu boleh berjualan.'], ['Buat listing', 'Terbitkan Surprise Bag atau produk isi pasti lengkap dengan stok, harga, jam pickup, halal, dan alergen.'], ['Layani pickup', 'Pembeli datang saat jendela pickup. Pindai QR atau masukkan kode 6 digit untuk menyerahkan pesanan.']];
  const why = [
    ['Sisa produksi jadi pemasukan', 'Makanan layak yang biasanya terbuang tetap terjual, tanpa mengubah cara produksimu.'],
    ['Pembeli bayar di awal', 'Tidak ada reservasi tanpa bayar. Pesanan yang masuk sudah lunas, jadi stokmu tidak tertahan oleh pembeli yang tidak jadi datang.'],
    ['Kamu yang mengatur', 'Tentukan jumlah stok, harga, dan jam pickup sendiri. Stok bisa ditandai habis kapan saja.'],
    ['Pickup tanpa ribet', 'Cukup pindai QR pembeli atau masukkan kode 6 digit. Tidak perlu mengantar.'],
    ['Info halal dan alergen jelas', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen, sehingga pembeli percaya dan tidak ada salah paham.'],
    ['Dibantu langsung oleh admin', 'Ada Chat admin untuk bertanya atau melapor, dan FAQ merchant untuk jawaban cepat.'],
  ];
  app.innerHTML = `
    <div class="wrap"><section class="hero">
      <div><span class="tag">Untuk merchant</span>
        <h1 style="margin:14px 0">Ubah sisa produksi jadi pemasukan, tanpa ada yang terbuang.</h1>
        <p>Eman membantu tokomu menjual makanan layak yang tersisa di akhir hari kepada pembeli di sekitarmu, dengan pembayaran di awal dan pengambilan langsung di toko.</p>
        <div class="vstat ${st[0]}" role="status" style="margin:18px 0"><div class="vt">${st[1]}</div><div>${st[2]}</div></div>
        <div class="row" style="margin:14px 0"><a class="btn fill big" href="#/merchant" id="ml-go">${st[3]}</a><a class="btn big" href="#/support">Chat admin</a></div></div>
      <div class="ph hero-img" aria-hidden="true">${img(3, 900, 760, 'bakery,bread', 'min-height:380px')}</div>
    </section></div>

    <section class="dark"><div class="wrap"><div class="eyebrow">Cara kerja untuk merchant</div><h2 style="font-size:clamp(28px,3.6vw,42px);margin:8px 0 22px">Empat langkah sampai pesanan pertama</h2>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${steps.map((x, k) => `<div class="mstep ${k < now ? 'done' : k === now ? 'now' : ''}"><b>${k < now ? '&check;' : k + 1}</b><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join('')}</div></div></section>

    <div class="wrap">
      <section><div style="text-align:center;max-width:640px;margin:0 auto 24px"><h2>Kenapa berjualan di Eman?</h2><p class="muted" style="font-size:17px">Alat sederhana untuk memanfaatkan sisa produksi dengan aturan yang jelas bagi toko dan pembeli.</p></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${why.map((w) => `<div class="card"><div class="accent"></div><h3>${w[0]}</h3><span class="muted">${w[1]}</span></div>`).join('')}</div></section>

      <section id="jenis"><div style="text-align:center;margin-bottom:24px"><h2>Dua jenis listing</h2><p class="muted" style="font-size:17px">Pilih yang paling cocok untuk produkmu. Keduanya wajib mencantumkan status halal dan alergen.</p></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          <div class="card" style="gap:10px"><div class="ph" style="aspect-ratio:900/420">${img(4, 900, 420)}</div><h3>Surprise Bag</h3><span class="muted">Blind box dari sisa produksi. Kamu menulis daftar kemungkinan isi (boleh hanya 1 jenis), pembeli tahu apa yang mungkin didapat tetapi isi persisnya kejutan. Hindari kata terlalu umum seperti "aneka roti sisa hari ini".</span></div>
          <div class="card" style="gap:10px"><div class="ph" style="aspect-ratio:900/420">${img(5, 900, 420)}</div><h3>Produk isi pasti</h3><span class="muted">Jual item tertentu dengan harga lebih murah. Tulis setiap item, jumlah, dan harga normalnya. Eman menghitung nilai aslinya otomatis dan harga jualmu tidak boleh melebihi harga normal.</span></div></div></section>

      <section><div style="text-align:center;margin-bottom:20px"><h2>Aturan main yang perlu kamu tahu</h2></div>
        <div class="panel" style="max-width:820px;margin:0 auto"><ol class="rules">${RULES.map((r) => `<li>${r}</li>`).join('')}
          <li>Pembeli membayar penuh di awal. Tidak ada reservasi, pembatalan, maupun refund. Pesanan yang tidak diambil sampai jendela pickup tutup dinyatakan hangus.</li></ol></div></section>

      <section><h2 style="margin-bottom:16px">Pertanyaan yang sering ditanyakan</h2>${MFAQ.slice(0, 5).map((f) => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}
        <div class="row" style="margin-top:14px"><a class="pill-link" href="#/faq-merchant">Lihat semua FAQ merchant &rarr;</a><a class="pill-link" href="#/support">Tanya admin lewat chat &rarr;</a></div></section>
    </div>`;
  $('#ml-go').onclick = () => { pageMerchant.tab = st[4]; };
}

// ---------- ilustrasi langkah "Cara menggunakan Eman" (SVG, tanpa internet) ----------
function stepArt(k) {
  const F = 'font-family="DM Sans, Arial, sans-serif"';
  const INK = '#17402F', CREAM = '#F7F4EC', GOLD = '#E0B540', MINT = '#9FCB98';
  const bg = `<defs><linearGradient id="sg${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d6a4f"/><stop offset="1" stop-color="#0f2e22"/></linearGradient>
      <filter id="sh${k}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000" flood-opacity=".35"/></filter></defs>
    <rect width="900" height="720" fill="url(#sg${k})"/><circle cx="790" cy="100" r="150" fill="#fff" opacity=".05"/><circle cx="90" cy="650" r="190" fill="#fff" opacity=".05"/>
    <circle cx="120" cy="140" r="12" fill="${GOLD}" opacity=".85"/><circle cx="830" cy="600" r="9" fill="${MINT}" opacity=".85"/><circle cx="740" cy="660" r="6" fill="${GOLD}" opacity=".7"/>`;
  const phone = `<g filter="url(#sh${k})"><rect x="300" y="70" width="300" height="580" rx="44" fill="${CREAM}"/><rect x="314" y="84" width="272" height="552" rx="32" fill="#fff"/><rect x="412" y="94" width="76" height="14" rx="7" fill="${INK}" opacity=".15"/></g>`;
  const txt = (x, y, t, sz, w = 700, c = INK, a = 'start', o = 1) => `<text x="${x}" y="${y}" ${F} font-size="${sz}" font-weight="${w}" fill="${c}" text-anchor="${a}" opacity="${o}">${t}</text>`;
  const pill = (x, y, w, h, fill, label, c = INK, sz = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>${txt(x + w / 2, y + h / 2 + sz * 0.35, label, sz, 700, c, 'middle')}`;
  const donut = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D9923B"/><circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="#F2A7B8"/><circle cx="${x}" cy="${y}" r="${r * 0.28}" fill="#E8C99B"/>${[[-.5, -.5, 20], [.4, -.55, 70], [.55, .1, 130], [-.1, .6, 40], [-.6, .15, 100], [.1, -.7, 10]].map((q) => `<rect x="${x + q[0] * r - 4}" y="${y + q[1] * r - 1.5}" width="9" height="3" rx="1.5" fill="#fff" transform="rotate(${q[2]} ${x + q[0] * r} ${y + q[1] * r})"/>`).join('')}`;
  const qr = (x, y, n, cell, seed) => {
    let out = `<rect x="${x - 8}" y="${y - 8}" width="${n * cell + 16}" height="${n * cell + 16}" rx="12" fill="#fff"/>`; let v = seed;
    const fin = (fx, fy) => `<rect x="${x + fx * cell}" y="${y + fy * cell}" width="${7 * cell}" height="${7 * cell}" fill="${INK}"/><rect x="${x + (fx + 1) * cell}" y="${y + (fy + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${x + (fx + 2) * cell}" y="${y + (fy + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="${INK}"/>`;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9)) continue;
      v = (v * 1103515245 + 12345) & 0x7fffffff; if (v % 100 < 52) out += `<rect x="${x + i * cell}" y="${y + j * cell}" width="${cell}" height="${cell}" fill="${INK}"/>`;
    }
    return out + fin(0, 0) + fin(n - 7, 0) + fin(0, n - 7);
  };
  const bag = (x, y, w, h) => `<g filter="url(#sh${k})"><path d="M${x + w * .3} ${y} q0 -${h * .28} ${w * .2} -${h * .28} q${w * .2} 0 ${w * .2} ${h * .28}" fill="none" stroke="#8B5A2B" stroke-width="7" stroke-linecap="round"/>
    <path d="M${x} ${y} h${w} l${w * .06} ${h} h-${w * 1.12} z" fill="#C99557"/><path d="M${x} ${y} h${w} l${w * .015} ${h * .22} h-${w * 1.03} z" fill="#B5803F"/>${txt(x + w / 2, y + h * .62, 'eman', Math.round(w * .24), 800, '#fff', 'middle', .92)}</g>`;
  let body = '';
  if (k === 0) {            // TEMUKAN: daftar penawaran di ponsel
    const card = (y, kind, label, price, thumb) => `<rect x="334" y="${y}" width="232" height="176" rx="18" fill="${CREAM}"/><rect x="344" y="${y + 10}" width="212" height="98" rx="12" fill="#E8C99B"/>${thumb}
      ${pill(352, y + 18, kind.length * 6.4 + 22, 22, '#fff', kind, INK, 11)}${txt(346, y + 132, label, 15)}<rect x="346" y="${y + 144}" width="92" height="8" rx="4" fill="${INK}" opacity=".25"/>${pill(498, y + 126, 58, 26, GOLD, price, INK, 12)}`;
    body = phone + txt(334, 142, 'Jelajahi', 26, 800) + `<rect x="334" y="158" width="232" height="40" rx="20" fill="#EEF3EF"/><circle cx="356" cy="177" r="8" fill="none" stroke="${INK}" stroke-width="3"/><path d="M362 183 l8 8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><rect x="380" y="173" width="90" height="8" rx="4" fill="${INK}" opacity=".2"/>`
      + card(214, 'Surprise Bag', 'Roti Sore', 'Rp30rb', donut(500, 284, 30))
      + card(404, 'Produk isi pasti', 'Paket Donat', 'Rp22rb', `<path d="M452 490 q4 -50 48 -52 q44 2 48 52 q-48 14 -96 0z" fill="#D9923B"/><path d="M468 468 q32 -18 64 0" fill="none" stroke="#B8741F" stroke-width="4" stroke-linecap="round"/><path d="M474 480 q26 -12 52 0" fill="none" stroke="#F3C27A" stroke-width="4" stroke-linecap="round"/>`)
      + `<g filter="url(#sh${k})"><path d="M175 218 a40 40 0 1 1 80 0 q0 34 -40 70 q-40 -36 -40 -70z" fill="${GOLD}"/><circle cx="215" cy="218" r="14" fill="#fff"/></g>${pill(142, 306, 146, 34, '#fff', '263 m dari kamu', INK, 14)}
      <g filter="url(#sh${k})"><circle cx="672" cy="300" r="34" fill="#fff"/><path d="M672 322 s-24 -14 -24 -30 a12 12 0 0 1 24 -5 a12 12 0 0 1 24 5 c0 16 -24 30 -24 30z" fill="#C0392B"/></g>${pill(628, 352, 112, 30, GOLD, 'Segera berakhir', INK, 12)}`;
  } else if (k === 1) {     // BAYAR: pilihan pembayaran
    const row = (y, label, on) => `<rect x="334" y="${y}" width="232" height="46" rx="14" fill="${on ? '#EAF3EC' : '#fff'}" stroke="${on ? INK : 'rgba(23,64,47,.25)'}" stroke-width="${on ? 2.5 : 1.5}"/><circle cx="358" cy="${y + 23}" r="9" fill="#fff" stroke="${INK}" stroke-width="2"/>${on ? `<circle cx="358" cy="${y + 23}" r="5" fill="${INK}"/>` : ''}${txt(378, y + 28, label, 15, 700)}`;
    body = phone + txt(334, 142, 'Pembayaran', 26, 800)
      + `<rect x="334" y="162" width="232" height="70" rx="16" fill="${CREAM}"/><rect x="344" y="172" width="50" height="50" rx="10" fill="#E8C99B"/>${donut(369, 197, 18)}${txt(404, 192, 'Surprise Bag', 15)}${txt(404, 212, 'Roti Sore', 13, 500, INK, 'start', .65)}`
      + txt(334, 262, 'Metode pembayaran', 13, 700, INK, 'start', .6) + row(274, 'QRIS', true) + row(328, 'Transfer bank', false) + row(382, 'Kartu debit / kredit', false)
      + `<line x1="334" y1="452" x2="566" y2="452" stroke="${INK}" opacity=".15"/>${txt(334, 486, 'Total', 17, 600)}${txt(566, 486, 'Rp30.000', 24, 800, INK, 'end')}<rect x="334" y="510" width="232" height="54" rx="27" fill="${INK}"/>${txt(450, 544, 'Bayar sekarang', 17, 800, CREAM, 'middle')}`
      + `<g filter="url(#sh${k})"><circle cx="690" cy="190" r="64" fill="${GOLD}"/><path d="M660 192 l22 22 l44 -46" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>${pill(634, 270, 112, 32, '#fff', 'Lunas di awal', INK, 13)}
      <g filter="url(#sh${k})" transform="rotate(-9 200 460)"><rect x="110" y="360" width="190" height="220" rx="20" fill="#fff"/>${qr(130, 384, 17, 8.5, 77)}${txt(205, 560, 'QRIS', 17, 800, INK, 'middle')}</g>`
      + `<g filter="url(#sh${k})"><rect x="640" y="470" width="150" height="94" rx="14" fill="${MINT}" transform="rotate(8 715 517)"/><rect x="640" y="494" width="150" height="16" fill="${INK}" opacity=".7" transform="rotate(8 715 517)"/></g>`;
  } else if (k === 2) {     // AMBIL DENGAN QR
    body = phone + pill(354, 130, 192, 32, '#EAF3EC', 'Siap diambil', '#2F6B4F', 14) + txt(450, 196, 'Tunjukkan ke kasir', 17, 800, INK, 'middle')
      + qr(366, 218, 21, 8, 5151) + `<g fill="none" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"><path d="M346 252 v-34 h34"/><path d="M554 218 h34 v34"/><path d="M346 400 v34 h34"/><path d="M554 434 h34 v-34"/></g><rect x="352" y="326" width="196" height="5" rx="2.5" fill="${GOLD}" opacity=".95"/><rect x="352" y="318" width="196" height="21" rx="6" fill="${GOLD}" opacity=".18"/>`
      + txt(450, 488, 'Atau sebutkan kode 6 digit', 14, 500, INK, 'middle', .7) + `<rect x="364" y="504" width="172" height="58" rx="29" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>${txt(450, 543, '482 915', 30, 800, INK, 'middle')}`
      + bag(655, 440, 150, 190) + `<g filter="url(#sh${k})"><circle cx="720" cy="230" r="52" fill="${MINT}"/><path d="M696 232 l16 16 l32 -34" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>${pill(662, 296, 116, 30, '#fff', 'Terverifikasi', INK, 13)}
      <g filter="url(#sh${k})"><rect x="90" y="280" width="170" height="130" rx="18" fill="#fff"/><rect x="104" y="296" width="142" height="14" rx="7" fill="${GOLD}"/>${[0, 1, 2].map((q) => `<rect x="${108 + q * 46}" y="326" width="38" height="62" rx="8" fill="${q === 1 ? '#EAF3EC' : CREAM}"/>`).join('')}${txt(175, 270, 'Toko', 15, 800, CREAM, 'middle')}</g>`;
  } else {                  // NIKMATI
    const pts = [0, 1, 2, 3, 4, 5, 6].map((i) => { const ang = 188 - i * 32.7, a = ang * Math.PI / 180; return [370 + 100 * Math.cos(a), 492 - 62 * Math.sin(a), [24, 33, 42, 50, 42, 33, 24][i], 90 - ang]; });
    const star = (x, y, r) => `<path d="M${x} ${y - r} L${x + r * .28} ${y - r * .28} L${x + r} ${y} L${x + r * .28} ${y + r * .28} L${x} ${y + r} L${x - r * .28} ${y + r * .28} L${x - r} ${y} L${x - r * .28} ${y - r * .28}z" fill="${GOLD}"/>`;
    body = `<ellipse cx="450" cy="590" rx="290" ry="34" fill="#000" opacity=".25"/><g filter="url(#sh${k})"><ellipse cx="450" cy="500" rx="290" ry="118" fill="${CREAM}"/><ellipse cx="450" cy="494" rx="228" ry="84" fill="#fff" stroke="${INK}" stroke-opacity=".12" stroke-width="3"/></g>`
      + pts.map((q) => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2] * .78}" ry="${q[2] * 1.1}" fill="#D9923B" stroke="#B8741F" stroke-width="3.5" transform="rotate(${q[3]} ${q[0]} ${q[1]})"/>`).join('')
      + pts.slice(1, 6).map((q) => `<path d="M${q[0] - q[2] * .5} ${q[1] - q[2] * .25} q${q[2] * .5} -${q[2] * .3} ${q[2]} 0" fill="none" stroke="#F3C27A" stroke-width="4" stroke-linecap="round" transform="rotate(${q[3]} ${q[0]} ${q[1]})"/>`).join('')
      + donut(592, 520, 52)
      + bag(100, 300, 140, 180)
      + `<g filter="url(#sh${k})"><path d="M690 330 h120 l-16 150 q-4 24 -44 24 q-40 0 -44 -24z" fill="#fff"/><path d="M810 360 q42 6 32 52 q-8 34 -46 28" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><ellipse cx="750" cy="332" rx="60" ry="10" fill="#6B4423"/></g>`
      + `<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"><path d="M722 296 q-16 -22 0 -42 q16 -20 0 -42"/><path d="M752 288 q-16 -22 0 -42 q16 -20 0 -42"/><path d="M782 296 q-16 -22 0 -42 q16 -20 0 -42"/></g>`
      + star(200, 190, 26) + star(640, 150, 20) + star(430, 150, 16) + star(840, 250, 14) + `<path d="M430 232 s-26 -16 -26 -34 a13 13 0 0 1 26 -6 a13 13 0 0 1 26 6 c0 18 -26 34 -26 34z" fill="#F2A7B8"/>`;
  }
  return `<svg viewBox="0 0 900 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi langkah ${k + 1}" xmlns="http://www.w3.org/2000/svg">${bg}${body}</svg>`;
}

function pageLanding() {
  if (S.user && S.user.role === 'merchant') return pageMerchantLanding();
  const faq = [
    ['Apakah saya harus punya akun?', 'Untuk melihat-lihat tidak perlu. Akun dibutuhkan saat membeli. Daftar gratis dan cepat.'],
    ['Apa bedanya Surprise Bag dan Produk isi pasti?', 'Surprise Bag adalah blind box: toko menyebut daftar kemungkinan isinya, tetapi isi persisnya kejutan. Produk isi pasti menyebut item apa saja yang kamu dapat beserta harga normalnya.'],
    ['Bagaimana dengan alergi dan halal?', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen. Periksa informasinya sebelum membayar.'],
    ['Bagaimana pembayarannya?', 'Pembayaran dilakukan penuh di awal saat memesan (QRIS, transfer bank, atau kartu debit/kredit). Tidak ada reservasi tanpa bayar.'],
    ['Bagaimana jika saya tidak mengambil pesanan?', 'Jika pesanan tidak diambil sampai jendela pickup tutup, dana tidak dikembalikan (hangus). Tidak ada pengecualian.'],
    ['Apakah ada pengantaran?', 'Saat ini hanya ambil sendiri (pickup) di toko.'],
  ];
  const why = [['Harga lebih murah', 'Makanan layak dijual jauh di bawah harga normalnya, dan harga normal selalu ditampilkan.'], ['Merchant terverifikasi', 'Setiap toko mengisi data usaha dan diperiksa admin sebelum bisa berjualan.'], ['Info halal dan alergen jelas', 'Setiap listing wajib mencantumkan status halal dan kemungkinan alergen.'], ['Pickup mudah dengan QR', 'Tunjukkan QR atau kode 6 digit ke kasir saat jendela pickup.']];
  const steps = [
    ['Temukan', 'Lihat Surprise Bag dan produk dari bakery dan jajanan pasar di sekitarmu. Masuk ke akunmu saat siap membeli.'],
    ['Bayar', 'Bayar penuh di awal lewat QRIS, transfer bank, atau kartu debit/kredit. Stok langsung terkunci untukmu.'],
    ['Ambil dengan QR', 'Datang saat jendela pickup dan tunjukkan QR. Jika QR gagal, sebutkan kode 6 digit.'],
    ['Nikmati', 'Nikmati makananmu. Pesanan yang tidak diambil sampai jendela tutup tidak dapat dikembalikan.'],
  ];
  const mer = [['Surprise Bag', 'Jual sisa produksi sebagai blind box. Kamu menulis daftar kemungkinan isi, jadi pembeli tahu apa yang mungkin didapat.', 'Bakery, jajanan pasar, dan lainnya'], ['Produk isi pasti', 'Jual item tertentu dengan harga lebih murah. Isi dan harga normal ditampilkan jelas, misalnya 1 donat, 1 salt bread, 1 roti tawar.', 'Bakery, kafe, dan toko makanan'], ['Verifikasi toko', 'Lengkapi data usaha, izin, dan status halal. Admin memeriksa sebelum listing pertamamu tayang.', 'Semua merchant']];
  app.innerHTML = `
    <div class="wrap"><section class="hero">
      <div><span class="tag">Surplus food marketplace</span>
        <h1 style="margin:14px 0">Selamatkan makanan enak, hemat di kantong.</h1>
        <p>Eman menghubungkanmu dengan bakery dan jajanan pasar. Dapatkan Surprise Bag dari makanan sisa yang masih layak, atau produk dengan isi dan harga yang jelas, setelah jam operasional dan dengan harga lebih terjangkau.</p>
        <div class="row" style="margin:20px 0">${S.user
          ? `<a class="btn fill big" href="${S.user.role === 'merchant' ? '#/merchant' : S.user.role === 'admin' ? '#/admin' : '#/discover'}">${S.user.role === 'customer' ? 'Lihat penawaran' : 'Buka dashboard'}</a>`
          : '<button class="btn fill big" id="cta-signup">Daftar gratis</button><button class="btn big" id="cta-login">Masuk</button>'}</div>
        ${S.user ? '' : '<div class="notice">Kamu bisa menjelajah tanpa akun. Masuk hanya diperlukan saat membeli.</div>'}</div>
      <div class="ph hero-img" aria-hidden="true">${img(0, 900, 760, 'bakery,bread', 'min-height:380px')}</div>
    </section>
    <div id="comm"></div>

    </div>

    <section class="dark" id="cara"><div class="wrap two" style="grid-template-columns:1fr 1fr;align-items:center;gap:40px">
      <div><div class="eyebrow">Cara menggunakan Eman</div><h2 id="sh" style="font-size:clamp(32px,4vw,48px);margin:8px 0 14px"></h2><p id="sd" style="font-size:18px;min-height:84px"></p>
        <div class="row" style="gap:14px"><button class="arrow" id="prev" aria-label="Langkah sebelumnya">&larr;</button><div class="dots" id="dots"></div><button class="arrow" id="next" aria-label="Langkah berikutnya">&rarr;</button></div></div>
      <div class="stage" id="stage" aria-hidden="true"></div></div></section>

    <div class="wrap">
    <section id="kenapa"><div style="text-align:center;max-width:640px;margin:0 auto 24px"><h2>Kenapa pakai Eman?</h2>
      <p class="muted" style="font-size:17px">Pembeli dapat harga lebih hemat dengan informasi yang jelas. Toko punya cara menjual sisa makanan layak tanpa ada yang terbuang.</p></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${why.map((w) => `<div class="card"><div class="accent"></div><h3>${w[0]}</h3><span class="muted">${w[1]}</span></div>`).join('')}</div></section>

    <section id="merchant"><div style="text-align:center;margin-bottom:24px"><h2>Solusi untuk merchant</h2>
      <p class="muted" style="font-size:17px;max-width:560px;margin:8px auto 0">Alat sederhana untuk memanfaatkan sisa produksi dan menjaga makanan layak tetap sampai ke pembeli.</p></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">${mer.map((m, k) => `<div class="card" style="padding:0 0 22px;overflow:hidden;gap:12px"><div class="ph" style="aspect-ratio:900/520">${img(k + 2, 900, 520)}</div><div style="padding:0 22px;display:flex;flex-direction:column;gap:10px"><h3>${m[0]}</h3><span>${m[1]}</span><span class="muted">Untuk: ${m[2]}</span></div></div>`).join('')}</div>
      ${S.user && S.user.role === 'merchant' ? '' : '<div class="row" style="justify-content:center;margin-top:20px"><button class="btn fill" id="cta-merchant">Daftar sebagai merchant</button></div>'}</section>
      <section><h2 style="margin-bottom:16px">Pertanyaan umum</h2>${faq.map((f) => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</section></div>`;
  communityImpact().then((h) => { const e = $('#comm'); if (e) e.innerHTML = h ? `<h3 style="text-align:center;margin:26px 0 0">${L('Dampak bersama Eman', 'Our impact together')}</h3>` + h : ''; });
  const su = $('#cta-signup'); if (su) su.onclick = () => authModal('signup');
  const li = $('#cta-login'); if (li) li.onclick = () => authModal('login');
  const cm = $('#cta-merchant'); if (cm) cm.onclick = () => authModal('signup', undefined, 'merchant');
  // Slider "Cara menggunakan Eman": gambar geser + zoom halus, teks naik-turun, titik memanjang.
  let i = 0, busy = false;
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('#stage'), sh = $('#sh'), sd = $('#sd');
  const title = (k) => `Langkah ${['satu', 'dua', 'tiga', 'empat'][k]}: ${steps[k][0]}`;
  const slide = (k) => {
    const d = document.createElement('div'); d.className = 'slide'; d.innerHTML = stepArt(k);
    // Langkah 4: foto orang menyantap roti dari internet. Jika gagal dimuat, ilustrasi di bawahnya tetap tampil.
    if (k === 3) { const im = document.createElement('img'); im.className = 'photo'; im.alt = ''; im.loading = 'lazy'; im.onerror = () => im.remove(); im.onload = () => im.classList.add('on'); im.src = 'https://loremflickr.com/900/720/eating,bread/all?lock=41'; d.appendChild(im); }
    return d;
  };
  $('#dots').innerHTML = steps.map((_, k) => `<button class="dot" data-k="${k}" aria-label="Langkah ${k + 1}"></button>`).join('');
  const paintDots = () => $('#dots').querySelectorAll('.dot').forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
  stage.innerHTML = '<div class="stepno"><span id="sn"></span></div>';
  const first = slide(0); first.classList.add('cur'); stage.prepend(first);
  sh.textContent = title(0); sd.textContent = steps[0][1]; $('#sn').textContent = '1 / 4'; paintDots();
  const go2 = (to, dir) => {
    if (busy || to === i) return; busy = true;
    const from = i; i = to; paintDots();
    const old = stage.querySelector('.slide.cur'), nu = slide(to);
    if (still) { old && old.remove(); nu.classList.add('cur'); stage.prepend(nu); sh.textContent = title(to); sd.textContent = steps[to][1]; $('#sn').textContent = `${to + 1} / 4`; busy = false; return; }
    nu.style.transform = `translateX(${dir * 12}%) scale(1.08)`; nu.style.opacity = '0'; stage.prepend(nu);
    void nu.offsetWidth;
    nu.classList.add('cur'); nu.style.transform = 'translateX(0) scale(1)'; nu.style.opacity = '1';
    if (old) { old.classList.remove('cur'); old.style.transform = `translateX(${-dir * 12}%) scale(1.02)`; old.style.opacity = '0'; setTimeout(() => old.remove(), 750); }
    // teks: keluar sebentar lalu masuk dari arah yang sama dengan gambar
    const out = [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-10}px)` }];
    const inn = [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }];
    [sh, sd].forEach((el) => el.animate(out, { duration: 200, easing: 'ease-in', fill: 'forwards' }));
    setTimeout(() => {
      sh.textContent = title(to); sd.textContent = steps[to][1];
      [sh, sd].forEach((el, n) => el.animate(inn, { duration: 420, delay: n * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }));
      const sn = $('#sn'); sn.textContent = `${to + 1} / 4`; sn.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    }, 200);
    setTimeout(() => (busy = false), 600);
  };
  $('#dots').querySelectorAll('.dot').forEach((d) => (d.onclick = () => go2(+d.dataset.k, +d.dataset.k > i ? 1 : -1)));
  $('#prev').onclick = () => go2((i + 3) % 4, -1);
  $('#next').onclick = () => go2((i + 1) % 4, 1);
}

async function pageDiscover() {
  loading();
  const st = pageDiscover.st || (pageDiscover.st = { q: '', cat: '', kind: '', radius: '', minp: '', maxp: '' });
  await syncGuestLoc();
  const loc = getLoc(); const strip = isCustomer() ? await impactStrip() : '';
  const section = (title, hint, list) => list.length ? `<div class="sect"><h3>${title}</h3>${hint ? `<p class="muted" style="margin:2px 0 12px">${hint}</p>` : ''}<div class="grid">${list.map(boxCard).join('')}</div></div>` : '';
  const draw = async () => {
    const qs = new URLSearchParams(); if (st.q) qs.set('q', st.q); if (st.cat) qs.set('category', st.cat); if (st.kind) qs.set('kind', st.kind);
    if (loc && loc.lat != null) { qs.set('lat', loc.lat); qs.set('lng', loc.lng); if (st.radius) qs.set('radius', st.radius); if (loc.city) qs.set('city', loc.city); }
    if (st.minp) qs.set('min_price', st.minp); if (st.maxp) qs.set('max_price', st.maxp);
    let boxes = (await api('/boxes?' + qs)).boxes;
    const prefs = (S.user && S.user.pref_categories) || [];
    if (prefs.length && !st.cat) { const rank = (b) => (prefs.includes(b.category) ? 0 : 1); boxes = boxes.map((b, i) => [b, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]); }
    if (loc && loc.lat == null && loc.city) { const c = loc.city.toLowerCase(); const near = (b) => String(b.city || '').toLowerCase().includes(c); boxes = [...boxes.filter((b) => b.status === 'available' && near(b)), ...boxes.filter((b) => !(b.status === 'available' && near(b)))]; }
    const live = boxes.filter((b) => b.status === 'available'), gone = boxes.filter((b) => b.status !== 'available');
    const soon = live.filter(endingSoon);
    const html = section('Segera berakhir', 'Jendela pickup tutup dalam 2 jam.', soon)
      + (st.kind !== 'fixed' ? section('Surprise Bag', 'Blind box: kemungkinan isi disebutkan, isi persis kejutan.', live.filter((b) => b.kind === 'surprise')) : '')
      + (st.kind !== 'surprise' ? section('Produk isi pasti', 'Isi dan harga normal sudah jelas sejak awal.', live.filter((b) => b.kind === 'fixed')) : '')
      + section('Belum bisa dibeli', 'Listing dari semua toko tetap ditampilkan. Yang ini pickup-nya sudah berakhir, stoknya habis, atau tokonya sedang ditinjau.', gone);
    $('#list').innerHTML = html || '<div class="empty"><h3>Belum ada penawaran yang cocok</h3><p>Coba ubah filter atau kata kunci pencarianmu.</p></div>';
  };
  app.innerHTML = `<div class="wrap"><section><h2>${loc ? L('Penawaran di dekatmu', 'Offers near you') : L('Penawaran', 'Offers')}</h2>${strip}
    <div class="locbar"><span>&#128205; ${loc ? `${L('Lokasi', 'Location')}: <b>${esc(loc.city || loc.label)}</b>` : L('Atur lokasimu untuk melihat makanan terdekat', 'Set your location to see the nearest food')}</span>
      <span class="row" style="gap:8px">${loc && loc.lat != null ? `<select id="rad" aria-label="${L('Radius', 'Radius')}">${[['', L('Semua jarak', 'Any distance')], ['2', '≤ 2 km'], ['5', '≤ 5 km'], ['10', '≤ 10 km'], ['25', '≤ 25 km']].map((r) => `<option value="${r[0]}" ${st.radius === r[0] ? 'selected' : ''}>${r[1]}</option>`).join('')}</select>` : ''}<button class="btn" id="locb">${loc ? L('Ubah lokasi', 'Change location') : L('Atur lokasi', 'Set location')}</button></span></div>
    <p class="muted" style="margin:0 0 8px;font-size:13px">${L('Pengiriman ke alamat: segera hadir. Saat ini pesanan diambil di toko (pickup).', 'Delivery: coming soon. For now orders are picked up at the shop.')}</p>
    <div class="row" style="margin:16px 0"><div style="flex:1;min-width:220px"><label for="q" style="margin:0 0 4px">Cari listing atau merchant</label><input id="q" placeholder="Cari listing atau merchant" value="${esc(st.q)}"></div>
      <div><label for="cat" style="margin:0 0 4px">Kategori</label><select id="cat"><option value="">Semua kategori</option>${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${st.cat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div><label for="minp" style="margin:0 0 4px">${L('Harga min (Rp)', 'Min price (Rp)')}</label><input id="minp" type="number" min="0" step="1000" inputmode="numeric" style="width:120px" placeholder="0" value="${esc(st.minp)}"></div>
      <div><label for="maxp" style="margin:0 0 4px">${L('Harga maks (Rp)', 'Max price (Rp)')}</label><input id="maxp" type="number" min="0" step="1000" inputmode="numeric" style="width:120px" placeholder="${L('Tanpa batas', 'No limit')}" value="${esc(st.maxp)}"></div></div>
    ${S.user && S.user.pref_categories && S.user.pref_categories.length && !st.cat ? `<p class="muted" style="margin:0 0 8px;font-size:13px">&#10084; ${L('Diurutkan sesuai preferensimu', 'Sorted by your preferences')}: ${S.user.pref_categories.map((c) => CAT[c]).join(', ')}. <a href="#/profile">${L('Ubah', 'Change')}</a></p>` : ''}
    <div class="tabs" role="group" aria-label="Jenis penawaran">${[['', 'Semua'], ['surprise', 'Surprise Bag'], ['fixed', 'Produk isi pasti']].map((k) => `<button data-k="${k[0]}" class="${st.kind === k[0] ? 'on' : ''}">${k[1]}</button>`).join('')}</div>
    <div id="list"></div></section></div>`;
  let tm; $('#q').oninput = (e) => { st.q = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 250); };
  $('#cat').onchange = (e) => { st.cat = e.target.value; pageDiscover(); };
  ['minp', 'maxp'].forEach((id) => { $('#' + id).oninput = (e) => { st[id] = e.target.value; clearTimeout(tm); tm = setTimeout(draw, 350); }; });
  $('#locb').onclick = () => locationDialog({ onDone: () => pageDiscover() });
  const rd = $('#rad'); if (rd) rd.onchange = (e) => { st.radius = e.target.value; draw(); };
  app.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { st.kind = b.dataset.k; pageDiscover(); }));
  await draw();
}

async function pageBox(id) {
  loading();
  const { box } = await api('/boxes/' + id);
  let qty = 1, pay = 'qris', disc = 0, vcode = '';
  const sub = () => box.price * qty;
  const contents = box.kind === 'surprise'
    ? `<div class="panel"><h3>Kemungkinan isi</h3><div class="chips">${String(box.possible_items || '').split(',').map((x) => `<span class="pill">${esc(x.trim())}</span>`).join('')}</div>
        <p class="muted" style="margin-bottom:0">Ini Surprise Bag: kamu mendapat beberapa dari daftar di atas. Isi persisnya ditentukan toko dan tidak bisa dipilih.</p></div>`
    : `<div class="panel"><h3>Isi paket</h3><div class="scroll"><table><tr><th>Item</th><th>Jml</th><th>Harga normal</th></tr>${box.items.map((it) => `<tr><td>${esc(it.name)}</td><td>${it.qty}</td><td>${rp(it.qty * it.normal_price)}</td></tr>`).join('')}
        <tr><td colspan="2"><b>Total harga normal</b></td><td><b>${rp(box.original_value)}</b></td></tr></table></div>
        <p class="muted" style="margin-bottom:0">Hemat ${rp(box.original_value - box.price)} dibanding membeli satuan.</p></div>`;
  const draw = () => {
    const can = isCustomer();
    app.innerHTML = `<div class="wrap"><section><a class="back" href="#/discover"><span class="bi" aria-hidden="true">&larr;</span>Kembali ke daftar</a>
      <div class="two" style="margin-top:14px"><div style="display:flex;flex-direction:column;gap:16px">
        <div class="thumb" style="height:300px">${img(box.id, 900, 560)}<span class="badge">${KIND[box.kind]}</span>${heart(box.merchant_id)}</div>
        <div><h2>${esc(box.title)}</h2><p style="margin:6px 0"><b>${esc(box.shop_name)}</b> &middot; ${CAT[box.category] || ''} ${box.shop_reviews ? '&middot; <a href="#" id="rv-go">' + ratingLine(box.shop_rating, box.shop_reviews) + '</a>' : ''}${box.distance_km != null ? ' &middot; ' + box.distance_km + ' km' : ''}</p>${box.description ? `<p>${esc(box.description)}</p>` : ''}</div>
        ${contents}
        <div class="panel"><h3>Halal dan alergen</h3>
          <p><span class="pill ${box.halal_status === 'non_halal' ? 'bad' : 'ok'}">${HALAL_FULL[box.halal_status] || 'Belum diisi'}</span></p>
          <p style="margin:8px 0 4px"><b>Kemungkinan alergen:</b></p><div class="chips">${(box.allergens || []).map((a) => `<span class="pill ${a === 'tidak_ada' ? 'ok' : ''}">${ALG[a] || esc(a)}</span>`).join('') || '<span class="muted">Belum diisi</span>'}</div>
          ${box.allergen_note ? `<p class="muted">${esc(box.allergen_note)}</p>` : ''}</div>
        <p><span class="pill">Pickup ${hm(box.pickup_start)}&ndash;${hm(box.pickup_end)}</span> <span class="pill">${box.stock <= 0 ? 'habis' : 'sisa ' + box.stock}</span></p>
        <div class="panel"><h3>Penyimpanan dan kedaluwarsa</h3><p style="margin:0">${box.expires_at ? `Makanan aman dikonsumsi sampai <b>${dt(box.expires_at)}</b>. Simpan di tempat sejuk dan tertutup.` : 'Penjual belum mencantumkan batas konsumsi. Tanyakan ke toko saat mengambil.'}</p></div>
        <p class="muted">Lokasi: ${esc(box.address)}${box.city ? ', ' + esc(box.city) : ''}</p>
        <div class="notice">Pesanan yang tidak diambil sampai jendela pickup tutup tidak dapat dibatalkan, dan dana tidak dikembalikan (hangus).</div>
        <div class="panel" id="rvbox" ${box.shop_reviews ? '' : 'hidden'}><h3>${L('Ulasan toko', 'Shop reviews')}</h3><div id="rvlist" class="muted">${L('Memuat...', 'Loading...')}</div></div></div>
      <aside class="panel" style="position:sticky;top:84px"><div class="price">${rp(box.price)}<span class="old">${rp(box.original_value)}</span></div>
        <label for="qty">Jumlah (maks 2)</label><select id="qty">${[1, 2].filter((n) => n <= box.stock).map((n) => `<option ${n === qty ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <label>Cara menerima pesanan</label>
        <div class="fulfil" role="radiogroup" aria-label="Cara menerima pesanan">
          <label class="fo on"><input type="radio" name="ful" value="pickup" checked><span><b>Ambil di toko (pickup)</b><small>Tunjukkan QR atau kode 6 digit saat jendela pickup.</small></span></label>
          <label class="fo off"><input type="radio" name="ful" value="delivery" disabled><span><b>Dikirim ke alamatmu</b><small>Segera hadir. Saat ini Eman hanya melayani pickup.</small></span></label>
        </div>
        <label for="pay">Pembayaran</label><select id="pay">${[['qris', 'QRIS (GoPay, OVO, DANA, BCA, dan lainnya)'], ['transfer', 'Transfer bank'], ['card', 'Kartu debit / kredit']].map((p) => `<option value="${p[0]}" ${pay === p[0] ? 'selected' : ''}>${p[1]}</option>`).join('')}</select>
        <label for="vc">Kode voucher</label><div class="row" style="flex-wrap:nowrap"><input id="vc" placeholder="Contoh: EMAN5" value="${esc(vcode)}"><button class="btn" id="vcb" type="button">Pakai</button></div>
        <div id="vmsg" class="muted" role="status"></div>
        <div style="margin-top:14px"><div class="sum"><span>Subtotal</span><span>${rp(sub())}</span></div>
        ${disc ? `<div class="sum"><span>Voucher</span><span>-${rp(disc)}</span></div>` : ''}
        <div class="sum t"><span>Total</span><span>${rp(sub() - disc)}</span></div></div>
        <p class="muted">Pembayaran dilakukan penuh sekarang. Pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan.</p>
        ${can && box.status !== 'available' ? `<div class="notice"><b>${OFFTXT[box.status]}.</b> Listing ini belum bisa dibeli.</div>` : can ? '<button class="btn fill big" id="buy" style="width:100%">Bayar sekarang</button><button class="btn big" id="addcart" style="width:100%;margin-top:8px">' + L('Tambah ke keranjang', 'Add to cart') + '</button><p class="muted" style="margin:6px 0 0;font-size:13px">' + L('Mau beli lebih dari satu listing dari toko ini? Masukkan ke keranjang.', 'Buying more than one listing from this shop? Use the cart.') + '</p>' : S.user ? `<div class="notice"><b>Akun merchant hanya untuk berjualan.</b> Untuk membeli, gunakan akun customer yang terpisah dari akun merchant.</div>` : '<div class="notice" style="margin-bottom:10px"><b>Masuk dulu untuk membeli.</b> Kamu bisa melihat semua listing tanpa akun.</div><button class="btn fill big" id="buy" style="width:100%">Masuk untuk membeli</button>'}
      </aside></div></section></div>`;
    $('#qty').onchange = (e) => { qty = +e.target.value; recheck(); };
    $('#pay').onchange = (e) => (pay = e.target.value);
    $('#vcb').onclick = () => { vcode = $('#vc').value.trim(); recheck(true); };
    const b = $('#buy'); if (b) b.onclick = buy;
    const ac = $('#addcart'); if (ac) ac.onclick = async () => { if (!S.user) return authModal('login', () => pageBox(id)); if (await cartAdd(box, qty)) toast(L('Ditambahkan ke keranjang.', 'Added to cart.')); };
    const lazyReviews = async () => { try { const d = await api(`/merchants/${box.merchant_id}/reviews`); if (d.count) { $('#rvbox').hidden = false; $('#rvlist').innerHTML = reviewList(d); } } catch {} };
    lazyReviews();
    const rg = $('#rv-go'); if (rg) rg.onclick = (e) => { e.preventDefault(); $('#rvbox').scrollIntoView({ behavior: 'smooth' }); };
  };
  const recheck = async (msg) => {
    if (!vcode) { disc = 0; return draw(); }
    try { const r = await api('/vouchers/check', { method: 'POST', body: { code: vcode, subtotal: sub() } }); disc = r.discount; draw(); if (msg) $('#vmsg').textContent = `Voucher ${r.code} dipakai: potongan ${rp(r.discount)}.`; }
    catch (e) { disc = 0; draw(); $('#vmsg').textContent = e.message; }
  };
  const buy = async () => {
    if (!S.user) return authModal('login', () => pageBox(id));
    try {
      const g = await api('/checkout', { method: 'POST', body: { items: [{ box_id: box.id, qty }], pay_method: pay, voucher_code: vcode || undefined } });
      go('/pay/' + g.group_id);
    } catch (e) { toast(e.message); }
  };
  draw();
}

const RULES = [
  'Isi listing harus sesuai deskripsi dan tidak menyesatkan. Surprise Bag wajib menyebut daftar kemungkinan isi, produk isi pasti wajib menyebut item dan harga normalnya.',
  'Status halal dan kemungkinan alergen setiap listing harus diisi dengan jujur. Produk non-halal wajib ditandai.',
  'Makanan harus layak konsumsi, tidak basi atau kedaluwarsa, dan dikemas dengan higienis.',
  'Pesanan yang sudah dibayar wajib disediakan dan tersedia untuk diambil pembeli.',
  'Data toko dan izin usaha harus benar. Eman dapat meminta bukti tambahan dan menonaktifkan akun yang melanggar.',
];
const LISTING_RULES = [
  'Listing ini adalah makanan sisa produksi yang masih layak, dan isinya sesuai dengan judul dan deskripsi yang kamu tulis. Tidak boleh ada informasi yang menyesatkan.',
  'Surprise Bag wajib menyebut daftar kemungkinan isi yang spesifik. Produk isi pasti wajib menyebut item, jumlah, dan harga normal yang benar.',
  'Status halal dan kemungkinan alergen sudah diisi dengan jujur. Produk non-halal sudah ditandai sebagai Non-halal.',
  'Tanggal aman dikonsumsi (kedaluwarsa) sudah benar. Makanan tidak basi, tidak kedaluwarsa, dan dikemas dengan higienis.',
  'Harga Eman tidak melebihi harga normal, dan stok yang diterbitkan memang tersedia.',
  'Pembeli membayar penuh di awal. Pesanan yang sudah dibayar wajib disediakan dan bisa diambil saat jendela pickup. Tidak ada reservasi, pembatalan, atau refund.',
  'Pesanan yang tidak diambil sampai jendela pickup tutup dinyatakan hangus. Tidak ada denda tambahan untuk pembeli.',
  'Eman dapat menonaktifkan listing yang tidak sesuai peraturan, dan admin akan menyampaikan alasannya lewat Chat admin.',
];
const dayName = (d) => DAYS.find((x) => x[0] === d)[1];
const fld = (id, label, val = '', attrs = '') => `<div><label for="${id}">${label}</label><input id="${id}" value="${esc(val)}" ${attrs}></div>`;
const allergenBoxes = () => `<fieldset class="fs"><legend>Kemungkinan alergen (wajib diisi)</legend><div class="chips">${Object.entries(ALG).map(([k, v]) => `<label class="chk"><input type="checkbox" name="al" value="${k}"> ${v}</label>`).join('')}</div></fieldset>`;
const halalRadios = (name, label, cur = '') => `<fieldset class="fs"><legend>${label}</legend><div class="chips">${Object.entries(HALAL_FULL).map(([k, v]) => `<label class="chk"><input type="radio" name="${name}" value="${k}" ${cur === k ? 'checked' : ''}> ${v}</label>`).join('')}</div></fieldset>`;
const radioVal = (name) => { const e = document.querySelector(`input[name=${name}]:checked`); return e ? e.value : ''; };
function bindAllergens(root) {
  root.querySelectorAll('input[name=al]').forEach((c) => (c.onchange = () => {
    if (!c.checked) return;
    root.querySelectorAll('input[name=al]').forEach((o) => { if (o !== c && (c.value === 'tidak_ada' || o.value === 'tidak_ada')) o.checked = false; });
  }));
}
const pickedAllergens = (root) => [...root.querySelectorAll('input[name=al]:checked')].map((c) => c.value);

// ----- Form profil toko (halaman sebelum listing) -----
function profileForm(m) {
  const days = m.open_days || [];
  return `<div class="panel" style="max-width:760px"><h3>Data toko dan legalitas</h3>
    ${m.verified ? '<div class="notice" style="margin-bottom:12px"><b>Tokomu sudah terverifikasi.</b> Jika kamu mengubah data lalu menyimpan, admin akan memverifikasi ulang. Selama menunggu, listing tidak tampil ke pembeli dan kamu belum bisa membuat listing baru. Pesanan yang sudah masuk tetap bisa diproses.</div>' : ''}
    <p class="muted">Semua kolom bertanda wajib harus diisi agar admin bisa memeriksa bahwa tokomu benar-benar ada.</p>
    <form id="pr" novalidate>
      <div class="f2">${fld('p-shop', 'Nama usaha (wajib)', m.shop_name)}<div><label for="p-cat">Kategori</label><select id="p-cat">${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${m.category === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <label for="p-addr">Alamat lengkap toko (wajib)</label><input id="p-addr" value="${esc(m.address)}" placeholder="Nama jalan, nomor, kelurahan, kode pos">
      <div class="f2">${fld('p-city', 'Kota / kecamatan (wajib)', m.city || '')}${fld('p-phone', 'Nomor telepon toko (wajib)', m.phone || '', 'inputmode="tel" placeholder="08xxxxxxxxxx"')}</div>
      ${fld('p-wa', 'Nomor WhatsApp (opsional)', m.whatsapp || '', 'inputmode="tel"')}
      <fieldset class="fs"><legend>Hari dan jam buka (wajib)</legend>
        <p class="muted" style="margin:0 0 8px">Semua hari tercentang otomatis. Hilangkan centang pada hari toko tutup, dan atur jam buka per hari.</p>
        <div class="scroll"><table class="dtab"><tr><th>Buka</th><th>Hari</th><th>Jam buka</th><th>Jam tutup</th></tr>${DAYS.map((d) => { const k = d[0]; const on = days.length ? days.includes(k) : true; const h = (m.open_hours || {})[k] || {};
          return `<tr data-day="${k}" class="${on ? '' : 'closed'}"><td><input type="checkbox" name="day" value="${k}" ${on ? 'checked' : ''} aria-label="Buka hari ${DAYFULL[k]}"></td><td><b>${DAYFULL[k]}</b></td><td><input type="time" name="dopen" value="${h.open || m.open_time || '07:00'}" ${on ? '' : 'disabled'}></td><td><input type="time" name="dclose" value="${h.close || m.close_time || '20:00'}" ${on ? '' : 'disabled'}></td></tr>`; }).join('')}</table></div>
        <button type="button" class="btn" id="dsame" style="margin-top:8px">Samakan semua jam dengan hari pertama yang buka</button></fieldset>
      ${halalRadios('p-halal', 'Status halal toko (wajib)', m.halal_status || '')}
      ${fld('p-cert', 'Nomor sertifikat halal (opsional, jika ada)', m.halal_cert_no || '')}
      <h3 style="margin-top:22px">Bukti usaha</h3>
      ${fld('p-nib', 'Nomor izin usaha / NIB (wajib)', m.business_license || '')}
      ${fld('p-maps', 'Link lokasi Google Maps toko (wajib)', m.maps_url || '', 'placeholder="https://maps.google.com/..."')}
      <label for="p-photo">Foto tampak depan toko (wajib)</label>
      <input id="p-photo" type="file" accept="image/jpeg,image/png,image/webp" style="padding:8px">
      <div id="photo-prev" class="photo-prev">${m.storefront_photo_url ? `<img src="${esc(m.storefront_photo_url)}" alt="Foto tampak depan toko" onerror="this.remove()">` : ''}</div>
      <span class="muted" id="photo-msg">Foto toko dari depan, terlihat papan nama jika ada. Maksimal 3 MB.</span>
      <label for="p-social">Username Instagram toko (opsional)</label>
      <div class="at"><span aria-hidden="true">@</span><input id="p-social" value="${esc(m.social_url || '')}" placeholder="namatoko" autocomplete="off" autocapitalize="off"></div>
      <h3 style="margin-top:22px">Rekening pencairan dana</h3>
      <div class="f2">${fld('p-bank', 'Nama bank (wajib)', m.bank_name || '')}${fld('p-bacc', 'Nama pemilik rekening (wajib)', m.bank_account_name || '')}</div>
      ${fld('p-bno', 'Nomor rekening (wajib)', m.bank_account_number || '', 'inputmode="numeric" autocomplete="off"')}
      <h3 style="margin-top:22px">Peraturan merchant Eman</h3>
      <ol class="rules">${RULES.map((r) => `<li>${r}</li>`).join('')}</ol>
      <label class="chk" style="margin-top:10px"><input type="checkbox" id="p-agree" ${m.onboarded ? "checked" : ""}> Saya telah membaca dan menyetujui peraturan merchant Eman.</label>
      <div class="err" id="pe" role="alert"></div>
      <button class="btn fill big" style="margin-top:14px">${m.onboarded ? 'Simpan perubahan' : 'Kirim untuk diverifikasi'}</button>
    </form></div>`;
}

// Popup konfirmasi: merchant harus membaca seluruh peraturan (gulir sampai bawah) sebelum data disimpan.
function confirmRules(verified, cfg = {}) {
  const rules = cfg.rules || RULES;
  return new Promise((resolve) => {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Konfirmasi peraturan merchant"><button class="x" aria-label="Tutup" id="cr-x">&times;</button>
      <h2>${cfg.title || 'Baca peraturan merchant dulu'}</h2>
      <p class="muted" style="margin-top:0">${cfg.intro || 'Sebelum menyimpan, pastikan kamu sudah membaca seluruh peraturan di bawah sampai selesai.'}</p>
      ${verified ? '<div class="notice" style="margin-bottom:10px"><b>Perhatian:</b> tokomu sudah terverifikasi. Jika datanya berubah, admin akan memverifikasi ulang dan listing tidak tampil sampai disetujui.</div>' : ''}
      <div class="rulebox" id="cr-box" tabindex="0"><ol class="rules" style="margin:0">${rules.map((r) => `<li>${r}</li>`).join('')}</ol></div>
      <p class="muted" id="cr-hint" style="margin:8px 0">Gulir sampai bawah untuk melanjutkan.</p>
      <label class="chk"><input type="checkbox" id="cr-ok" disabled> ${cfg.agree || 'Saya sudah membaca seluruh peraturan dan akan mematuhinya.'}</label>
      <div class="row" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn" id="cr-no">Batal</button><button type="button" class="btn fill" id="cr-go" disabled>${cfg.yes || 'Ya, simpan'}</button></div></div>`;
    const done = (v) => { m.hidden = true; m.innerHTML = ''; resolve(v); };
    const box = $('#cr-box'), ok = $('#cr-ok'), go2 = $('#cr-go');
    const atEnd = () => box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
    const check = () => { if (atEnd()) { ok.disabled = false; $('#cr-hint').textContent = 'Sudah dibaca sampai akhir. Centang untuk melanjutkan.'; } };
    box.onscroll = check; check();
    ok.onchange = () => (go2.disabled = !ok.checked);
    go2.onclick = () => done(true); $('#cr-no').onclick = () => done(false); $('#cr-x').onclick = () => done(false);
    m.onclick = (e) => { if (e.target === m) done(false); };
  });
}

// Kecilkan foto di browser (maks 1280px, JPEG) sebelum diupload
function shrink(file) {
  return new Promise((resolve, reject) => {
    const im = new Image(); const u = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, 1280 / Math.max(im.width, im.height)); const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); resolve(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => reject(new Error('File bukan foto yang valid.'));
    im.src = u;
  });
}

function bindProfile() {
  document.querySelectorAll('.dtab tr[data-day]').forEach((r) => {
    const cb = r.querySelector('input[name=day]');
    cb.onchange = () => { r.classList.toggle('closed', !cb.checked); r.querySelectorAll('input[type=time]').forEach((t) => (t.disabled = !cb.checked)); };
  });
  const same = $('#dsame'); if (same) same.onclick = () => {
    const first = [...document.querySelectorAll('.dtab tr[data-day]')].find((r) => r.querySelector('input[name=day]').checked); if (!first) return;
    const o = first.querySelector('[name=dopen]').value, c = first.querySelector('[name=dclose]').value;
    document.querySelectorAll('.dtab tr[data-day]').forEach((r) => { r.querySelector('[name=dopen]').value = o; r.querySelector('[name=dclose]').value = c; });
  };
  let photoPath = (S.merchant && S.merchant.storefront_photo_url) || '';
  $('#p-photo').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    $('#photo-msg').textContent = 'Mengupload...';
    try {
      const r = await api('/merchant/storefront-photo', { method: 'POST', body: { image: await shrink(f) } });
      photoPath = r.path; $('#photo-prev').innerHTML = `<img src="${r.path}" alt="Foto tampak depan toko">`; $('#photo-msg').textContent = 'Foto berhasil diupload.';
    } catch (er) { $('#photo-msg').textContent = er.message; }
  };
  $('#pr').onsubmit = async (e) => {
    e.preventDefault(); const v = (id) => $(id).value.trim();
    try {
      const body = { shop_name: v('#p-shop'), category: $('#p-cat').value, address: v('#p-addr'), city: v('#p-city'), phone: v('#p-phone'), whatsapp: v('#p-wa'),
        open_days: [...document.querySelectorAll('input[name=day]:checked')].map((c) => c.value),
        open_hours: Object.fromEntries([...document.querySelectorAll('.dtab tr[data-day]')].filter((r) => r.querySelector('input[name=day]').checked).map((r) => [r.dataset.day, { open: r.querySelector('[name=dopen]').value, close: r.querySelector('[name=dclose]').value }])),
        halal_status: radioVal('p-halal'), halal_cert_no: v('#p-cert'), business_license: v('#p-nib'), maps_url: v('#p-maps'), storefront_photo_url: photoPath, instagram: v('#p-social'),
        bank_name: v('#p-bank'), bank_account_name: v('#p-bacc'), bank_account_number: v('#p-bno'), agree_rules: $('#p-agree').checked };
      if (!(await confirmRules(!!(S.merchant && S.merchant.verified)))) return;
      const r = await api('/merchant/profile', { method: 'PUT', body });
      await loadMe(); toast(r.message); pageMerchant.tab = 'orders'; pageMerchant();
    } catch (er) { $('#pe').textContent = er.message; $('#pe').scrollIntoView({ block: 'center' }); }
  };
}

// ----- Form listing (Surprise Bag / Produk isi pasti) -----
function listingForm(kind, box) {
  const loc = (iso) => { const t = new Date(iso); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 16); };
  const d = (h) => { const t = new Date(Date.now() + h * 3600e3); t.setMinutes(Math.ceil(t.getMinutes() / 15) * 15, 0, 0); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 16); };
  const sur = kind === 'surprise'; const e = !!box;
  return `<form id="bf" class="panel" style="max-width:${e ? 'none' : '720px'}" novalidate>
    <h3>${e ? (sur ? 'Ubah Surprise Bag' : 'Ubah produk isi pasti') : sur ? 'Buat Surprise Bag' : 'Buat produk isi pasti'}</h3>
    <label for="bt">Judul</label><input id="bt" value="${e ? esc(box.title) : ''}" placeholder="${sur ? 'Surprise Bag Roti Sore' : 'Paket Donat, Salt Bread, dan Roti Tawar'}">
    ${sur ? `<label for="bi">Kemungkinan isi (wajib diisi)</label>
      <textarea id="bi" rows="3" class="auto" placeholder="donat gula, roti tawar, roti sosis, croissant, roti keju">${e ? esc(box.possible_items || '') : ''}</textarea>
      <div class="ex"><div><b>Contoh yang benar</b><br>donat gula, donat coklat, roti tawar, roti sosis, croissant, roti keju</div><div><b>Tidak diterima</b><br>aneka roti sisa hari ini</div></div>
      <p class="muted">Tulis jenis roti atau makanan yang mungkin didapat pembeli. Jika lebih dari satu, pisahkan dengan koma.</p>`
    : `<label>Isi paket (wajib) dan harga normal per item</label><div id="items"></div>
      <button type="button" class="btn" id="addItem" style="margin:8px 0">+ Tambah item</button><div id="normalTotal" class="notice">Total harga normal: Rp0</div>`}
    <label for="bd">Catatan tambahan (opsional)</label><textarea id="bd" rows="2" class="auto" placeholder="${sur ? 'Dibuat pagi ini, sebaiknya dikonsumsi hari yang sama' : 'Disimpan di suhu ruang, habiskan hari ini'}">${e ? esc(box.description || '') : ''}</textarea>
    <div class="f3"><div><label for="bs">Jumlah stok</label><input id="bs" type="number" min="1" value="${e ? box.stock : 5}"></div><div><label for="bp">Harga Eman (Rp)</label><input id="bp" type="number" min="1000" value="${e ? box.price : sur ? 30000 : 20000}"></div>
      ${sur ? `<div><label for="bo">Estimasi nilai asli (Rp)</label><input id="bo" type="number" min="1000" value="${e ? box.original_value : 90000}"></div>` : ''}</div>
    <div class="f2"><div><label for="b1">Pickup mulai</label><input id="b1" type="datetime-local" value="${e ? loc(box.pickup_start) : d(0.5)}"></div><div><label for="b2">Pickup selesai</label><input id="b2" type="datetime-local" value="${e ? loc(box.pickup_end) : d(3.5)}"></div></div>
    <label for="bx">Aman dikonsumsi sampai / kedaluwarsa (wajib)</label><input id="bx" type="datetime-local" value="${e && box.expires_at ? loc(box.expires_at) : d(27.5)}">
    <span class="muted">Pembeli melihat tanggal ini sebagai batas menyimpan dan memakan makanannya. Harus setelah jam pickup selesai.</span>
    ${halalRadios('bh', 'Status halal produk (wajib)', e ? box.halal_status : '')}
    ${allergenBoxes()}
    <label for="ba">Catatan alergen (opsional)</label><textarea id="ba" rows="2" class="auto" placeholder="Contoh: diproduksi di dapur yang juga mengolah kacang">${e ? esc(box.allergen_note || '') : ''}</textarea>
    <div class="err" id="be" role="alert"></div>
    <div class="row" style="margin-top:12px">${e ? '<button type="button" class="btn" id="bcancel">Batal</button>' : ''}<button class="btn fill">${e ? 'Simpan perubahan' : 'Terbitkan listing'}</button></div></form>`;
}
function bindListing(kind, refresh, box) {
  const f = $('#bf'); bindAllergens(f);
  if (box) { (box.allergens || []).forEach((a) => { const c = f.querySelector(`input[name=al][value="${a}"]`); if (c) c.checked = true; }); const bc = $('#bcancel'); if (bc) bc.onclick = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; }; }
  f.querySelectorAll('textarea.auto').forEach((t) => { const fit = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }; t.addEventListener('input', fit); fit(); });
  if (kind === 'fixed') {
    const wrap = $('#items');
    const calc = () => { const t = [...wrap.querySelectorAll('.irow')].reduce((s, r) => s + (+r.querySelector('.iq').value || 0) * (+r.querySelector('.ip').value || 0), 0); $('#normalTotal').textContent = 'Total harga normal: ' + rp(t); };
    const add = (n = '', q = 1, p = '') => {
      const r = document.createElement('div'); r.className = 'irow';
      r.innerHTML = `<input class="in" placeholder="Nama item, mis. Donat gula" value="${esc(n)}" aria-label="Nama item"><input class="iq" type="number" min="1" value="${q}" aria-label="Jumlah"><input class="ip" type="number" min="500" placeholder="Harga normal" value="${p}" aria-label="Harga normal satuan"><button type="button" class="btn" aria-label="Hapus item">&times;</button>`;
      r.querySelector('button').onclick = () => { if (wrap.children.length > 1) { r.remove(); calc(); } };
      r.oninput = calc; wrap.appendChild(r); calc();
    };
    if (box && box.items && box.items.length) box.items.forEach((it) => add(it.name, it.qty, it.normal_price)); else { add('Donat gula', 1, 8000); add('Salt bread', 1, 12000); add('Roti tawar', 1, 18000); }
    $('#addItem').onclick = () => add();
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const body = { kind, title: $('#bt').value.trim(), description: $('#bd').value.trim(), stock: +$('#bs').value, price: +$('#bp').value,
        pickup_start: $('#b1').value ? new Date($('#b1').value).toISOString() : '', pickup_end: $('#b2').value ? new Date($('#b2').value).toISOString() : '',
        expires_at: $('#bx').value ? new Date($('#bx').value).toISOString() : '',
        halal_status: radioVal('bh'), allergens: pickedAllergens(f), allergen_note: $('#ba').value.trim() };
      if (kind === 'surprise') { body.possible_items = $('#bi').value; body.original_value = +$('#bo').value; }
      else body.items = [...f.querySelectorAll('.irow')].map((r) => ({ name: r.querySelector('.in').value, qty: +r.querySelector('.iq').value, normal_price: +r.querySelector('.ip').value }));
      if (box) { await api('/boxes/' + box.id, { method: 'PUT', body: { ...body, full: true } }); $('#modal').hidden = true; $('#modal').innerHTML = ''; toast('Listing diperbarui.'); refresh(); return; }
      if (!(await confirmRules(false, { rules: LISTING_RULES, title: 'Syarat dan ketentuan listing', intro: 'Sebelum menerbitkan, baca syarat dan ketentuan listing di bawah sampai selesai dan pastikan listingmu sudah sesuai.', agree: 'Saya menyatakan listing ini sudah sesuai dengan peraturan Eman.', yes: 'Terbitkan listing' }))) return;
      body.agree_rules = true;
      await api('/boxes', { method: 'POST', body }); toast('Listing diterbitkan.'); refresh();
    } catch (er) { $('#be').textContent = er.message; }
  };
}

async function pageProducts() {
  if (!S.user || S.user.role !== 'merchant') return go('/discover');
  loading();
  const m = S.merchant || {}; const ok = !!m.onboarded && !!m.verified;
  const { boxes } = await api('/merchant/boxes');
  const live = boxes.filter((b) => b.active && b.status === 'available'), rest = boxes.filter((b) => !(b.active && b.status === 'available'));
  const sec = (t, list) => list.length ? `<h3 style="margin:26px 0 12px">${t}</h3><div class="grid">${list.map((b) => boxCard(b, true)).join('')}</div>` : '';
  app.innerHTML = `<div class="wrap"><section><div class="row" style="justify-content:space-between"><h2 style="margin:0">Produk saya</h2><a class="btn fill" href="#/merchant" id="np">Buat listing baru</a></div>
    <p class="muted">Listing milik tokomu. Ubah isi, harga, stok, jadwal pickup, atau tanggal kedaluwarsa langsung di sini. Merchant tidak bisa melihat listing toko lain atau membeli.</p>
    ${ok ? '' : '<div class="notice">Tokomu belum terverifikasi, jadi listing belum bisa diubah atau tampil ke pembeli.</div>'}
    ${boxes.length ? sec('Sedang dijual', live) + sec('Tidak tampil ke pembeli', rest) : '<div class="empty"><h3>Belum ada listing</h3><p>Buat Surprise Bag atau produk isi pasti pertamamu.</p></div>'}</section></div>`;
  $('#np').onclick = (e) => { e.preventDefault(); pageMerchant.tab = 'surprise'; go('/merchant'); };
  const reload = () => pageProducts();
  const put = async (id, body, msg) => { try { await api('/boxes/' + id, { method: 'PUT', body }); toast(msg); reload(); } catch (e) { toast(e.message); } };
  app.querySelectorAll('[data-soldout]').forEach((b) => (b.onclick = () => put(b.dataset.soldout, { stock: 0 }, 'Ditandai habis.')));
  app.querySelectorAll('[data-toggle]').forEach((b) => (b.onclick = () => put(b.dataset.toggle, { active: b.dataset.on === '1' }, b.dataset.on === '1' ? 'Listing ditampilkan.' : 'Listing disembunyikan.')));
  app.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => {
    const box = boxes.find((x) => x.id === +b.dataset.edit); const md = $('#modal'); md.hidden = false;
    md.innerHTML = `<div class="modal" style="max-width:740px;width:100%;max-height:92vh;overflow:auto;padding:0;background:transparent;box-shadow:none">${listingForm(box.kind, box)}</div>`;
    md.onclick = (e) => { if (e.target === md) { md.hidden = true; md.innerHTML = ''; } };
    bindListing(box.kind, reload, box);
  }));
}

async function pageMerchant() {
  if (!S.user || S.user.role !== 'merchant') { app.innerHTML = `<div class="wrap"><div class="empty"><h2>Dashboard merchant</h2><p>Daftar atau masuk sebagai merchant.</p><button class="btn fill" id="s">Daftar merchant</button> <button class="btn" id="l">Masuk</button></div></div>`; $('#s').onclick = () => authModal('signup'); $('#l').onclick = () => authModal('login'); return; }
  loading();
  const m = S.merchant || {};
  const ready = !!m.onboarded, ok = ready && !!m.verified;
  const rs = m.review_status, rdocs = (() => { try { return Array.isArray(m.review_docs) ? m.review_docs : JSON.parse(m.review_docs || '[]'); } catch { return []; } })();
  let tab = pageMerchant.tab || (m.onboarded && !m.verified && (m.review_status === 'rejected' || m.review_status === 'needs_docs') ? 'profile' : 'orders');
  if (!ready) tab = 'profile';
  const tabs = [['orders', 'Pesanan'], ['sales', 'Data penjualan'], ['pickup', 'Verifikasi pickup'], ['reviews', 'Ulasan'], ['surprise', 'Surprise Bag'], ['fixed', 'Produk isi pasti'], ['profile', 'Profil toko']];
  let inner = '';
  const lock = ok ? '' : `<div class="notice">${ready ? 'Data tokomu sedang diperiksa admin. Fitur ini terbuka setelah kamu diverifikasi.' : 'Lengkapi data toko di tab Profil toko dulu.'}</div>`;
  let docsPanel = '';
  if (tab === 'profile' && ready && !ok && rs === 'needs_docs') {
    const up = (await api('/merchant/documents')).documents;
    docsPanel = `<div class="panel" style="max-width:760px;margin-bottom:14px"><h3>Dokumen tambahan yang diminta admin</h3><p class="muted" style="margin-top:0">Unggah foto atau scan (JPG, PNG, WEBP, maks 3 MB) untuk setiap dokumen, lalu kirim ulang profil di bawah.</p>${rdocs.map((dn) => `<div style="margin-bottom:10px"><label>${esc(dn)}</label><input type="file" accept="image/jpeg,image/png,image/webp" data-doc="${esc(dn)}" style="padding:8px"><span class="muted" data-docmsg="${esc(dn)}">${up.some((u) => u.label === dn) ? 'Sudah diunggah.' : ''}</span></div>`).join('')}</div>`;
  }
  if (tab === 'profile') inner = docsPanel + (ready ? '' : '<div class="notice" style="margin-bottom:14px"><b>Langkah pertama:</b> lengkapi data toko dan legalitas. Setelah itu admin memverifikasi, baru kamu bisa membuat listing.</div>') + profileForm(m) + merchantLocationPanel(m);
  else if (tab === 'reviews') inner = await merchantReviewsTab();
  else if (!ok && (tab === 'surprise' || tab === 'fixed')) inner = lock;
  else if (tab === 'orders') {
    const { orders } = await api('/merchant/orders');
    inner = orders.length ? `<div class="scroll"><table><tr><th>#</th><th>Customer</th><th>Listing</th><th>Jml</th><th>Pembayaran</th><th>Status</th></tr>${orders.map((o) => `<tr><td>${o.id}</td><td>${esc(o.customer_name)}${o.late_notice && o.status === 'paid' ? ' <span class="pill">terlambat</span>' : ''}</td><td>${esc(o.box_title)}</td><td>${o.qty}</td><td>${rp(o.total)} (${FUND[o.payment_status]})</td><td><span class="pill ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada pesanan.</p>';
  } else if (tab === 'sales') {
    const sd = await api('/merchant/sales'); const sm = sd.summary;
    const tile = (v, l, cls = '') => `<div class="stile ${cls}"><b>${v}</b><span>${l}</span></div>`;
    inner = `<h3>Data penjualan</h3><p class="muted" style="margin-top:0">Ringkasan semua pesanan yang masuk ke tokomu. Pembeli membayar di awal, jadi pesanan yang tidak diambil tetap menjadi pemasukan.</p>
      <div class="sgrid">${tile(rp(sm.revenue), 'Total pemasukan')}${tile(sm.orders, 'Total pesanan')}${tile(sm.units, 'Porsi terjual')}${tile(sm.picked_up + ' (' + rp(sm.picked_revenue) + ')', 'Sudah diambil', 'ok')}${tile(sm.awaiting + ' (' + rp(sm.awaiting_revenue) + ')', 'Menunggu diambil')}${tile(sm.no_show + ' (' + rp(sm.no_show_revenue) + ')', 'Tidak diambil (hangus)', 'bad')}${tile(sm.stock_left, 'Sisa stok listing aktif')}</div>
      <h3 style="margin-top:26px">Per listing</h3>
      ${sd.by_box.length ? `<div class="scroll"><table><tr><th>Listing</th><th>Jenis</th><th>Pesanan</th><th>Porsi terjual</th><th>Diambil</th><th>Hangus</th><th>Pemasukan</th></tr>${sd.by_box.map((b) => `<tr><td>${esc(b.title)}</td><td>${b.kind === 'fixed' ? 'Produk isi pasti' : 'Surprise Bag'}</td><td>${b.orders}</td><td>${b.units}</td><td>${b.picked_up}</td><td>${b.no_show}</td><td>${rp(b.revenue)}</td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada penjualan.</p>'}
      <h3 style="margin-top:26px">14 hari terakhir</h3>
      ${sd.by_day.length ? `<div class="scroll"><table><tr><th>Tanggal</th><th>Pesanan</th><th>Pemasukan</th></tr>${sd.by_day.map((d) => `<tr><td>${new Date(d.date + 'T00:00:00').toLocaleDateString(LOC(), { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>${d.orders}</td><td>${rp(d.revenue)}</td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada penjualan.</p>'}`;
  } else if (tab === 'pickup') {
    inner = `<h3>Verifikasi pickup</h3><p class="muted">Pindai QR pelanggan lalu konfirmasi. Jika QR gagal, masukkan kode 6 digit secara manual.</p>
      <form id="pf" style="max-width:380px"><label for="pc">Kode pickup 6 digit (atau isi QR)</label><input id="pc" inputmode="numeric" autocomplete="off" placeholder="123456"><div class="err" id="pe" role="alert"></div><button class="btn fill" style="margin-top:12px">Verifikasi</button></form>`;
  } else {
    const { boxes } = await api('/merchant/boxes'); const mine = boxes.filter((b) => b.kind === tab);
    inner = `<p class="muted" style="max-width:640px">${tab === 'surprise' ? 'Surprise Bag adalah blind box. Pembeli tahu daftar kemungkinan isinya, tetapi isi persisnya kejutan.' : 'Produk isi pasti: pembeli tahu item apa saja yang didapat beserta harga normalnya.'}</p>${listingForm(tab)}
      <h3 style="margin:24px 0 10px">Inventori ${tab === 'surprise' ? 'Surprise Bag' : 'produk'}</h3><div class="scroll"><table><tr><th>Listing</th><th>Harga</th><th>Sisa</th><th>Halal</th><th>Pickup</th><th>Status</th><th></th></tr>${mine.map((b) => `<tr><td>${esc(b.title)}</td><td>${rp(b.price)}</td><td>${b.stock}</td><td>${HALAL_SHORT[b.halal_status] || '-'}</td><td>${hm(b.pickup_start)}&ndash;${hm(b.pickup_end)}</td><td>${b.disabled_reason ? `<span class="pill bad">Dinonaktifkan admin</span><div class="muted" style="font-size:13px;margin-top:4px;max-width:260px">Alasan: ${esc(b.disabled_reason)}</div>` : new Date(b.pickup_end) <= Date.now() ? '<span class="pill bad">Pickup sudah lewat, tidak tampil</span>' : b.stock <= 0 || !b.active ? '<span class="pill">Tidak tampil</span>' : '<span class="pill ok">Tampil ke pembeli</span>'}</td><td><div class="row" style="gap:6px;flex-wrap:nowrap">${b.disabled_reason ? '' : `<button class="btn" data-resched="${b.id}" data-st="${b.stock}">Atur jadwal</button>`}${b.stock > 0 ? `<button class="btn" data-sold="${b.id}">Tandai habis</button>` : '<span class="pill">habis</span>'}</div></td></tr>`).join('') || '<tr><td colspan="7">Belum ada listing.</td></tr>'}</table></div>`;
  }
  const bn = ready && !ok && rs === 'rejected' ? { c: 'bad', t: 'Pengajuan toko tidak disetujui', x: `Alasan admin: ${esc((m.review_note || '-').replace(/[.\s]+$/, ""))}. Perbaiki data di tab Profil toko lalu kirim ulang.` }
    : ready && !ok && rs === 'needs_docs' ? { c: 'bad', t: 'Admin membutuhkan dokumen tambahan', x: `Dokumen yang diminta: ${rdocs.map(esc).join(', ')}. Catatan admin: ${esc((m.review_note || '-').replace(/[.\s]+$/, ""))}. Unggah di tab Profil toko lalu kirim ulang.` }
    : !ready ? { c: 'bad', t: 'Data toko belum lengkap', x: 'Lengkapi Profil toko lalu kirim untuk diverifikasi. Listing belum bisa dibuat dan belum tampil ke pembeli.' }
    : ok ? { c: 'ok', t: 'Toko terverifikasi', x: 'Tokomu sudah disetujui admin. Listing yang kamu terbitkan sekarang tampil ke pembeli.' }
    : { c: 'wait', t: 'Menunggu verifikasi admin', x: 'Data tokomu sudah terkirim dan sedang diperiksa. Sampai disetujui, kamu belum bisa membuat listing dan tokomu belum tampil ke pembeli. Ada pertanyaan? Hubungi admin lewat menu Chat admin.' };
  const returned = ready && !ok && (rs === 'rejected' || rs === 'needs_docs');
  const stepNow = !ready || returned ? 0 : ok ? 3 : 1;
  const steps = ['Isi profil toko', 'Diperiksa admin', 'Mulai berjualan'];
  app.innerHTML = `<div class="wrap"><section><h2>${esc(m.shop_name || 'Merchant')}</h2>
    <div class="vstat ${bn.c}" role="status"><div class="vt">${bn.t}</div><div>${bn.x}</div>
      <ol class="vsteps">${steps.map((x, k) => `<li class="${k < stepNow ? 'done' : k === stepNow ? 'now' : ''}"><span>${k < stepNow ? '&#10003;' : k + 1}</span>${x}</li>`).join('')}</ol></div>
    <div class="tabs">${tabs.map((t) => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>${inner}</section></div>`;
  app.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { pageMerchant.tab = b.dataset.t; pageMerchant(); }));
  if (tab === 'profile') { bindProfile(); bindMerchantLocation(m); }
  app.querySelectorAll('[data-doc]').forEach((inp) => (inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; const msg = app.querySelector(`[data-docmsg="${CSS.escape(inp.dataset.doc)}"]`); msg.textContent = 'Mengupload...';
    try { await api('/merchant/documents', { method: 'POST', body: { label: inp.dataset.doc, image: await shrink(f) } }); msg.textContent = 'Berhasil diunggah.'; } catch (er) { msg.textContent = er.message; }
  }));
  if (ok && (tab === 'surprise' || tab === 'fixed')) bindListing(tab, pageMerchant);
  const pf = $('#pf'); if (pf) pf.onsubmit = async (e) => {
    e.preventDefault(); const v = $('#pc').value.trim();
    try { const r = await api('/orders/pickup', { method: 'POST', body: /^\d{6}$/.test(v) ? { code: v } : { token: v } }); toast(r.orders && r.orders.length > 1 ? `Pickup berhasil untuk ${r.orders.length} pesanan.` : `Pickup berhasil untuk pesanan #${r.order.id}.`); $('#pc').value = ''; $('#pe').textContent = ''; }
    catch (er) { $('#pe').textContent = er.message; }
  };
  app.querySelectorAll('[data-resched]').forEach((b) => (b.onclick = () => {
    const loc = (h) => { const t = new Date(Date.now() + h * 3600e3); t.setMinutes(Math.ceil(t.getMinutes() / 15) * 15, 0, 0); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 16); };
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><button class="x" aria-label="Tutup" id="rc">&times;</button><h2>Atur jadwal pickup</h2>
      <p class="muted">Listing hanya tampil ke pembeli selama jam pickup belum lewat dan stok masih ada. Pakai ini untuk menjual ulang listing yang sama hari ini.</p>
      <form id="rf" novalidate><div class="f2"><div><label for="r1">Pickup mulai</label><input id="r1" type="datetime-local" value="${loc(0.5)}"></div><div><label for="r2">Pickup selesai</label><input id="r2" type="datetime-local" value="${loc(3.5)}"></div></div>
      <label for="rx">Aman dikonsumsi sampai / kedaluwarsa</label><input id="rx" type="datetime-local" value="${loc(27.5)}">
      <label for="r3">Jumlah stok</label><input id="r3" type="number" min="1" value="${Math.max(+b.dataset.st, 5)}">
      <div class="err" id="re" role="alert"></div><button class="btn fill big" style="width:100%;margin-top:14px">Simpan dan tampilkan</button></form></div>`;
    const close = () => { m.hidden = true; m.innerHTML = ''; };
    $('#rc').onclick = close; m.onclick = (e) => { if (e.target === m) close(); };
    $('#rf').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api('/boxes/' + b.dataset.resched, { method: 'PUT', body: { stock: +$('#r3').value, active: true, pickup_start: new Date($('#r1').value).toISOString(), pickup_end: new Date($('#r2').value).toISOString(), expires_at: new Date($('#rx').value).toISOString() } });
        close(); toast('Jadwal disimpan. Listing tampil ke pembeli.'); pageMerchant();
      } catch (er) { $('#re').textContent = er.message; }
    };
  }));
  app.querySelectorAll('[data-sold]').forEach((b) => (b.onclick = async () => { try { await api('/boxes/' + b.dataset.sold, { method: 'PUT', body: { stock: 0 } }); pageMerchant(); } catch (e) { toast(e.message); } }));
}

// ---------- chat / aduan ke admin (merchant) ----------
const TCAT = { verifikasi: 'Verifikasi toko', listing: 'Listing', pesanan: 'Pesanan / pickup', pembayaran: 'Pembayaran', teknis: 'Masalah teknis', komplain_merchant: 'Komplain terhadap merchant', komplain_customer: 'Komplain terhadap customer', lainnya: 'Lainnya' };
const TCAT_BY_ROLE = { merchant: ['verifikasi', 'listing', 'pesanan', 'pembayaran', 'teknis', 'komplain_customer', 'lainnya'], customer: ['pesanan', 'pembayaran', 'komplain_merchant', 'teknis', 'lainnya'] };
const when = (iso) => new Date(iso).toLocaleString(LOC(), { dateStyle: 'medium', timeStyle: 'short' });
function needMerchant() {
  if (S.user && (S.user.role === 'merchant' || S.user.role === 'customer')) return false;
  app.innerHTML = `<div class="wrap"><div class="empty"><h2>Perlu masuk</h2><p>Masuk dengan akun customer atau merchant untuk memakai halaman ini.</p><button class="btn fill" id="l">Masuk</button></div></div>`;
  $('#l').onclick = () => authModal('login'); return true;
}
async function pageSupport(id) {
  if (needMerchant()) return;
  if (id) return pageThread(id);
  loading();
  const { tickets } = await api('/support/tickets');
  const isC = S.user.role === 'customer';
  app.innerHTML = `<div class="wrap"><section><h2>${isC ? 'Bantuan dan komplain' : 'Chat dan aduan ke admin'}</h2>${isC
    ? '<p class="muted" style="max-width:620px">Ada masalah dengan pesanan, pembayaran, atau merchant? Kirim komplain di sini. Admin membalas di halaman ini. Ingat: pesanan yang tidak diambil sampai jendela pickup tutup tetap hangus.</p>'
    : '<p class="muted" style="max-width:620px">Tanya soal verifikasi, listing, pesanan, atau laporkan masalah. Admin membalas di sini. Cek juga <a href="#/faq-merchant">FAQ merchant</a> dulu, mungkin pertanyaanmu sudah terjawab.</p>'}
    <div class="two" style="margin-top:16px;grid-template-columns:1fr 1fr"><div><h3 style="margin-bottom:10px">Percakapan kamu</h3>${tickets.map((t) => `<a class="card" style="margin-bottom:10px" href="#/support/${t.id}"><div class="row" style="justify-content:space-between"><b>${esc(t.subject)}</b><span class="pill ${t.status === 'resolved' ? 'ok' : ''}">${t.status === 'resolved' ? 'Selesai' : 'Terbuka'}</span></div>
      <span class="muted">${TCAT[t.category]} &middot; ${when(t.updated_at)}</span><span class="muted">${esc((t.last_message || '').slice(0, 90))}</span>${t.unread_user ? '<span class="pill" style="background:var(--gold);align-self:flex-start">Balasan baru</span>' : ''}</a>`).join('') || '<p class="muted">Belum ada percakapan.</p>'}</div>
    <form class="panel" id="nt" novalidate><h3>${isC ? 'Komplain baru' : 'Aduan baru'}</h3><label for="ts">Judul</label><input id="ts" placeholder="${isC ? 'Contoh: Toko tutup saat jam pickup' : 'Contoh: Verifikasi toko belum selesai'}">
      <label for="tc">Kategori</label><select id="tc">${TCAT_BY_ROLE[S.user.role].map((k) => `<option value="${k}">${TCAT[k]}</option>`).join('')}</select>
      <label for="tr">Nomor pesanan atau nama toko (opsional)</label><input id="tr" maxlength="80" placeholder="Contoh: #123 atau Toko Roti Sari">
      <label for="tm">Pesan</label><textarea id="tm" rows="4" class="auto" placeholder="Jelaskan masalah atau pertanyaanmu selengkap mungkin"></textarea>
      <div class="err" id="te" role="alert"></div><button class="btn fill" style="margin-top:12px">Kirim ke admin</button></form></div></section></div>`;
  const ta = $('#tm'); ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
  $('#nt').onsubmit = async (e) => {
    e.preventDefault();
    try { const r = await api('/support/tickets', { method: 'POST', body: { subject: $('#ts').value, category: $('#tc').value, order_ref: $('#tr').value, message: ta.value } }); toast('Aduan terkirim.'); go('/support/' + r.id); }
    catch (er) { $('#te').textContent = er.message; }
  };
}
async function pageThread(id) {
  loading();
  const draw = async (keepDraft) => {
    const { ticket: t, messages } = await api('/support/tickets/' + id);
    const draft = keepDraft && $('#rb') ? $('#rb').value : '';
    app.innerHTML = `<div class="wrap" style="max-width:760px"><section><a class="back" href="#/support"><span class="bi" aria-hidden="true">&larr;</span>Semua percakapan</a>
      <div class="row" style="justify-content:space-between;margin:12px 0"><h2 style="font-size:26px">${esc(t.subject)}</h2><span class="pill ${t.status === 'resolved' ? 'ok' : ''}">${t.status === 'resolved' ? 'Selesai' : 'Terbuka'}</span></div>
      <p class="muted">${TCAT[t.category] || ''} &middot; dibuat ${when(t.created_at)}${t.order_ref ? ' &middot; ref: ' + esc(t.order_ref) : ''}</p>
      <div class="chat" id="chat">${messages.map((m) => `<div class="msg ${m.sender_role === 'admin' ? 'adm' : 'me'}"><div class="who">${m.sender_role === 'admin' ? 'Admin Eman' : 'Kamu'} &middot; ${when(m.created_at)}</div>${esc(m.body)}</div>`).join('')}</div>
      <form id="rf" class="panel" style="margin-top:14px" novalidate><label for="rb" style="margin-top:0">Balas</label><textarea id="rb" rows="3" class="auto" placeholder="Tulis pesan..."></textarea>
        <div class="err" id="re" role="alert"></div><div class="row" style="margin-top:10px"><button class="btn fill">Kirim</button>${t.status === 'open' ? '<button type="button" class="btn" id="rs">Tandai selesai</button>' : ''}</div></form></section></div>`;
    const rb = $('#rb'); rb.value = draft; rb.addEventListener('input', () => { rb.style.height = 'auto'; rb.style.height = rb.scrollHeight + 'px'; });
    const c = $('#chat'); c.scrollTop = c.scrollHeight;
    $('#rf').onsubmit = async (e) => { e.preventDefault(); try { await api(`/support/tickets/${id}/messages`, { method: 'POST', body: { body: rb.value } }); draw(); } catch (er) { $('#re').textContent = er.message; } };
    const rs = $('#rs'); if (rs) rs.onclick = async () => { await api(`/support/tickets/${id}/resolve`, { method: 'POST' }); toast('Percakapan ditandai selesai.'); draw(); };
  };
  await draw();
  clearInterval(window.__poll);   // balasan admin dicek tiap 10 detik selama percakapan terbuka
  window.__poll = setInterval(async () => {
    if (location.hash !== '#/support/' + id) return clearInterval(window.__poll);
    const rb = $('#rb'); if (rb && rb.value) return;   // jangan ganggu saat sedang mengetik
    try { await draw(true); } catch {}
  }, 10000);
}

const MFAQ = [
  ['Bagaimana cara mulai berjualan di Eman?', 'Daftar sebagai merchant, lalu isi Profil toko (alamat, jam buka, status halal, NIB, link Google Maps, foto tampak depan toko, dan rekening). Setelah dikirim, admin memeriksa datanya. Kamu bisa membuat listing setelah toko disetujui.'],
  ['Kenapa tokoku masih "Menunggu verifikasi"?', 'Admin memeriksa data dan bukti usaha satu per satu. Selama status ini, listing belum bisa dibuat. Jika terasa terlalu lama atau ada data yang perlu diperbaiki, hubungi admin lewat menu Chat admin.'],
  ['Apa bedanya Surprise Bag dan Produk isi pasti?', 'Surprise Bag adalah blind box: kamu menyebut jenis makanan yang mungkin didapat pembeli, isi persisnya kejutan. Produk isi pasti menyebut item, jumlah, dan harga normal tiap item, jadi pembeli tahu persis apa yang didapat.'],
  ['Kenapa listing Surprise Bag-ku ditolak?', 'Kolom kemungkinan isi tidak boleh terlalu umum, misalnya "aneka roti sisa hari ini". Sebutkan jenis makanannya, misalnya "donat gula, roti tawar, croissant". Satu jenis saja boleh, asalkan jelas.'],
  ['Apakah status halal dan alergen wajib diisi?', 'Ya, untuk setiap listing. Pilih Halal atau Non-halal, dan pilih kemungkinan alergen atau "Tidak ada alergen". Informasi harus jujur karena pembeli mengandalkannya.'],
  ['Bagaimana cara memverifikasi pesanan saat pembeli datang?', 'Buka tab Verifikasi pickup di dashboard. Pindai QR pembeli atau masukkan kode 6 digit yang ditunjukkan pembeli, lalu konfirmasi.'],
  ['Bagaimana jika pembeli tidak datang?', 'Pembayaran dilakukan di awal. Jika pesanan tidak diambil sampai jendela pickup tutup, pesanan otomatis menjadi no-show dan dana pembeli hangus tanpa pengecualian. Tombol "Saya terlambat" milik pembeli hanya memberi tahu kamu, tidak mengubah aturan ini.'],
  ['Bagaimana jika stok habis atau saya tidak bisa menyiapkan pesanan?', 'Gunakan tombol "Tandai habis" di Inventori supaya listing tidak lagi dipesan. Pesanan yang sudah dibayar wajib disediakan, jadi pastikan stok yang kamu terbitkan memang tersedia.'],
  ['Bisakah akun merchant dipakai untuk membeli?', 'Tidak. Akun merchant hanya untuk berjualan. Untuk membeli, buat akun customer dengan email berbeda.'],
  ['Bagaimana menghubungi admin?', 'Lewat menu Chat admin: buat aduan baru, pilih kategori, dan tulis pesanmu. Balasan admin muncul di percakapan yang sama, dan menu akan diberi titik kuning kalau ada balasan baru.'],
];
const INFO = {
  syarat: ['Syarat & Ketentuan', [
    ['Pembayaran', 'Pembayaran dilakukan penuh di awal. Eman tidak menyediakan reservasi.'],
    ['Pembatalan dan pengembalian dana', 'Pesanan yang sudah dibayar tidak dapat dibatalkan dan dananya tidak dikembalikan.'],
    ['Pesanan tidak diambil', 'Jika jendela pickup berakhir dan pesanan belum diambil, dana hangus tanpa pengecualian. Tidak ada denda tambahan. Tombol "Saya terlambat" hanya memberi tahu merchant dan tidak memperpanjang jendela pickup.'],
    ['Pengambilan pesanan', 'Pesanan hanya bisa diambil langsung di toko (pickup) dengan menunjukkan QR atau kode 6 digit kepada merchant.'],
    ['Surprise Bag', 'Isi persisnya ditentukan toko. Pembeli hanya tahu daftar kemungkinan isi, status halal, dan kemungkinan alergen.'],
    ['Akun', 'Akun merchant hanya untuk berjualan. Untuk membeli, gunakan akun customer terpisah.'],
  ]],
  privasi: ['Kebijakan Privasi', [
    ['Data yang kami simpan', 'Nama, email, riwayat pesanan, dan untuk merchant data toko serta legalitas usaha.'],
    ['Kata sandi', 'Kata sandi disimpan dalam bentuk terenkripsi (hash) dan tidak pernah bisa dibaca oleh tim Eman.'],
    ['Data pembayaran dan bank', 'Nomor rekening merchant hanya dilihat admin untuk keperluan pencairan dan ditampilkan sebagian (disamarkan).'],
    ['Penggunaan data', 'Data dipakai hanya untuk menjalankan layanan Eman: pesanan, verifikasi merchant, dan bantuan pengguna.'],
  ]],
  keamanan: ['Keamanan pangan', [
    ['Halal dan alergen', 'Setiap listing wajib mencantumkan status halal (Halal atau Non-halal) dan kemungkinan alergen. Baca sebelum membeli.'],
    ['Makanan surplus', 'Makanan Eman adalah sisa produksi hari itu yang masih layak. Konsumsi pada hari yang sama atau sesuai catatan dari toko.'],
    ['Penyimpanan', 'Simpan di tempat sejuk dan tertutup. Jika ragu terhadap kondisi makanan, jangan dikonsumsi.'],
    ['Alergi berat', 'Isi Surprise Bag tidak bisa dipilih. Jika alergimu serius, pilih Produk isi pasti atau tanyakan ke toko.'],
  ]],
};
const INFO_ID = {
  privasi: ['Kebijakan Privasi', [
    ['Tentang kebijakan ini', 'Eman adalah marketplace makanan surplus (sisa produksi yang masih layak) yang menghubungkan toko (merchant) dengan pembeli (customer). Kebijakan ini menjelaskan data apa yang kami kumpulkan, untuk apa dipakai, siapa yang bisa melihatnya, dan hak kamu atas data tersebut. Dengan membuat akun kamu menyetujui kebijakan ini. Kami berupaya mengikuti prinsip pelindungan data pribadi sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.'],
    ['Data customer yang kami simpan', ['Nama lengkap dan alamat email.', 'Kata sandi, hanya dalam bentuk terenkripsi (hash).', 'Riwayat pesanan: listing, jumlah, total bayar, metode pembayaran, status, serta kode QR dan kode 6 digit pickup.', 'Daftar toko favorit dan pilihan bahasa tampilan.', 'Pesan yang kamu kirim ke admin, jika ada.']],
    ['Data merchant yang kami simpan', ['Nama penanggung jawab, email, dan kata sandi terenkripsi.', 'Data toko: nama usaha, kategori, alamat, kota, nomor telepon dan WhatsApp, jam buka per hari, status halal dan nomor sertifikat halal (jika ada), nomor izin usaha (NIB), tautan lokasi Google Maps, akun Instagram, dan foto tampak depan toko.', 'Data rekening pencairan dana: nama bank, nama pemilik, dan nomor rekening.', 'Dokumen tambahan yang diminta admin saat verifikasi, serta riwayat listing, penjualan, dan percakapan dengan admin.']],
    ['Data yang tersimpan di browser', 'Agar kamu tetap masuk dan pengaturanmu diingat, Eman menyimpan token sesi dan pilihan bahasa di penyimpanan lokal browser (local storage). Eman tidak memakai cookie iklan dan tidak memasang pelacak pihak ketiga untuk iklan. Keluar dari akun menghapus token sesi dari browser.'],
    ['Untuk apa data dipakai', ['Membuat dan mengamankan akun serta memverifikasi email.', 'Memproses pesanan, pembayaran, pickup, dan penandaan pesanan yang tidak diambil.', 'Memverifikasi toko dan menjaga keamanan pangan, termasuk status halal dan alergen.', 'Memberi bantuan lewat Chat admin dan menangani aduan.', 'Menyajikan data penjualan kepada merchant.', 'Mencegah penyalahgunaan dan penipuan, serta memenuhi kewajiban hukum.', 'Memperbaiki layanan, misalnya lewat alasan pengguna menghapus akun (disimpan tanpa identitas).']],
    ['Siapa yang bisa melihat datamu', ['Customer: nama dan email kamu terlihat oleh admin Eman. Merchant hanya melihat nama dan detail pesanan yang masuk ke tokonya, tidak melihat emailmu.', 'Merchant: informasi toko yang bersifat publik (nama, kategori, alamat, jam buka, status halal, listing) terlihat oleh semua pengunjung. Data legalitas dan dokumen hanya terlihat oleh admin. Nomor rekening hanya terlihat sebagian (disamarkan) bahkan oleh admin.', 'Admin Eman melihat data seperlunya untuk verifikasi, bantuan, dan pengawasan. Kata sandi tidak pernah bisa dilihat siapa pun.', 'Kami tidak menjual data pribadimu dan tidak membagikannya untuk keperluan iklan. Data dapat diberikan kepada pihak berwenang jika diwajibkan oleh hukum.']],
    ['Pembayaran', 'Pembayaran dilakukan penuh di awal lewat metode yang tersedia (QRIS, transfer bank, atau kartu debit/kredit). Eman tidak menyimpan nomor kartu atau PIN. Data pembayaran yang kami simpan hanya berupa metode, jumlah, dan status pembayaran.'],
    ['Keamanan data', ['Kata sandi disimpan dengan hash yang kuat dan tidak dapat dibaca tim Eman.', 'Percobaan masuk dan permintaan sensitif dibatasi untuk mencegah penyalahgunaan.', 'Penggantian email butuh kode verifikasi ke email baru, alasan, dan kata sandi saat ini.', 'Akses admin dipisahkan dari akun pengguna dan memakai login tersendiri.', 'Tidak ada sistem yang sepenuhnya kebal. Jika terjadi kebocoran data yang berisiko bagi kamu, kami akan memberi tahu sesuai ketentuan yang berlaku.']],
    ['Berapa lama data disimpan', ['Selama akunmu aktif.', 'Setelah akun dihapus, data pribadi (nama, email, kata sandi, favorit, percakapan, data toko dan rekening) dihapus atau dianonimkan.', 'Catatan transaksi tetap disimpan tanpa identitas pribadi untuk pembukuan, penyelesaian sengketa, dan kewajiban hukum.', 'Alasan penghapusan akun disimpan tanpa identitas untuk perbaikan layanan.']],
    ['Hak kamu', ['Melihat dan memperbarui nama serta kata sandi di halaman Profil.', 'Mengganti email lewat verifikasi kode.', 'Menghapus akun dan data pribadimu lewat menu Hapus akun di Profil. Akun tidak bisa dihapus selama masih ada pesanan yang belum diambil.', 'Meminta salinan data, koreksi, atau menarik persetujuan dengan mengirim email ke halo@eman.id.']],
    ['Pengguna di bawah umur', 'Eman ditujukan untuk pengguna dewasa. Pengguna di bawah umur sebaiknya memakai Eman dengan sepengetahuan dan pendampingan orang tua atau wali.'],
    ['Perubahan kebijakan dan kontak', 'Kebijakan ini dapat diperbarui. Perubahan penting akan diinformasikan di Eman. Pertanyaan tentang privasi dapat dikirim ke halo@eman.id atau, untuk merchant, lewat Chat admin.'],
  ]],
  keamanan: ['Keamanan pangan', [
    ['Prinsip Eman', 'Eman hanya untuk makanan sisa produksi hari itu yang masih layak dan aman dikonsumsi, bukan makanan basi atau rusak. Keamanan pangan adalah tanggung jawab bersama: merchant menyiapkan dan menjelaskan makanannya dengan jujur, pembeli menyimpan dan mengonsumsinya dengan benar. Eman sebagai platform memverifikasi toko, mewajibkan informasi penting, dan dapat menonaktifkan listing yang melanggar.'],
    ['Kewajiban merchant: kelayakan makanan', ['Hanya jual makanan yang layak: tidak basi, tidak berjamur, tidak berbau atau berasa menyimpang, dan tidak berubah warna atau tekstur secara tidak wajar.', 'Jangan jual makanan yang sudah melewati tanggal kedaluwarsa pada kemasan atau yang kemasannya rusak, bocor, atau menggembung.', 'Jangan jual makanan yang pernah disajikan, disentuh, atau dikembalikan pembeli lain.', 'Jangan jual produk yang dilarang atau memerlukan izin yang tidak kamu miliki, termasuk minuman beralkohol dan bahan yang tidak boleh diedarkan.', 'Makanan berisiko tinggi (misalnya yang berbahan daging, ayam, seafood, susu segar, telur setengah matang, atau santan) harus dijaga suhunya dan dijual hanya jika benar-benar masih aman.']],
    ['Kebersihan dan penanganan', ['Penjamah makanan menjaga kebersihan: cuci tangan, memakai penutup rambut dan sarung tangan atau alat saji bersih, dan tidak menangani makanan saat sakit.', 'Peralatan, wadah, dan area kerja dibersihkan secara berkala.', 'Pisahkan bahan atau makanan mentah dari yang matang untuk mencegah kontaminasi silang.', 'Simpan makanan sesuai jenisnya: suhu ruang yang sejuk dan kering untuk roti dan kue kering, lemari pendingin untuk produk yang mudah rusak. Jangan biarkan makanan mudah rusak terlalu lama di suhu ruang (umumnya tidak lebih dari 2 jam).', 'Gunakan kemasan bersih yang layak untuk makanan dan tutup rapat.']],
    ['Izin dan standar usaha', 'Merchant bertanggung jawab memiliki izin yang sesuai dengan jenis usahanya, misalnya NIB, izin usaha pangan olahan rumahan (PIRT) atau izin edar dari BPOM bila diwajibkan, dan memenuhi ketentuan keamanan pangan yang berlaku di Indonesia (antara lain UU No. 18 Tahun 2012 tentang Pangan). Eman dapat meminta dokumen tambahan saat verifikasi.'],
    ['Pelabelan dan tanggal aman dikonsumsi', ['Setiap listing wajib mencantumkan tanggal dan jam "Aman dikonsumsi sampai" yang jujur dan harus setelah jam pickup selesai.', 'Sebaiknya kemasan juga diberi nama produk, tanggal produksi, dan tanggal aman dikonsumsi.', 'Pembeli sebaiknya mengonsumsi makanan sebelum batas waktu tersebut, atau lebih cepat jika makanan mudah rusak.']],
    ['Alergen', ['Merchant wajib memilih kemungkinan alergen: gluten (gandum), telur, susu, kacang, kedelai, seafood, wijen, atau "Tidak ada alergen".', 'Tulis catatan alergen bila ada risiko kontaminasi silang, misalnya dapur juga mengolah kacang.', 'Isi Surprise Bag tidak bisa dipilih pembeli. Pembeli dengan alergi serius sebaiknya memilih Produk isi pasti atau bertanya ke toko sebelum membeli.', 'Pembeli bertanggung jawab membaca informasi alergen sebelum membayar. Jika ragu, jangan dikonsumsi.']],
    ['Halal', ['Setiap listing wajib berstatus Halal atau Non-halal.', 'Tandai Halal hanya bila bahan dan proses produksinya memang halal. Produk yang mengandung bahan non-halal atau belum bisa dipastikan kehalalannya harus ditandai Non-halal.', 'Merchant yang memiliki sertifikat halal dapat mencantumkan nomornya di profil toko. Informasi halal yang tidak benar dapat menyebabkan listing atau toko dinonaktifkan.']],
    ['Tips untuk pembeli', ['Ambil pesanan tepat waktu dan bawa tas atau wadah sendiri bila perlu.', 'Periksa makanan saat menerima: kemasan, bau, dan tampilan. Jika ada yang janggal, jangan dikonsumsi dan sampaikan ke toko saat itu juga.', 'Segera konsumsi atau simpan di kulkas jika makanan mudah rusak. Jangan biarkan di suhu ruang atau di dalam kendaraan panas terlalu lama.', 'Panaskan kembali makanan yang memang disajikan hangat sampai benar-benar panas.', 'Ibu hamil, anak kecil, lansia, dan orang dengan daya tahan tubuh lemah sebaiknya ekstra hati-hati dan hanya memilih makanan yang kondisinya jelas aman.']],
    ['Tanda makanan tidak aman', 'Jangan dikonsumsi bila makanan berbau asam atau busuk, berlendir, berjamur, rasanya menyimpang, kemasannya menggembung atau bocor, atau sudah melewati batas aman dikonsumsi. Lebih baik dibuang daripada menanggung risiko sakit.'],
    ['Jika terjadi masalah', ['Hentikan konsumsi makanan yang dicurigai dan simpan kemasannya.', 'Jika muncul gejala seperti mual, muntah, diare, ruam, atau sesak napas, segera cari bantuan medis. Untuk reaksi alergi berat, hubungi layanan darurat.', 'Laporkan ke Eman: merchant lewat Chat admin, customer lewat email halo@eman.id dengan menyebut nomor pesanan dan nama toko.', 'Eman meninjau laporan, dapat meminta penjelasan atau bukti dari merchant, menonaktifkan listing, atau menonaktifkan toko jika terbukti melanggar.']],
    ['Tindakan Eman terhadap pelanggaran', 'Listing yang tidak sesuai aturan dapat dinonaktifkan oleh admin dengan alasan yang disampaikan ke merchant. Verifikasi toko dapat dicabut, dan Eman dapat meminta dokumen tambahan atau menolak pengajuan toko. Pelanggaran berat atau berulang dapat berujung pada penutupan akun.'],
    ['Batasan tanggung jawab', 'Eman adalah platform perantara. Mutu, kehalalan, dan keamanan makanan menjadi tanggung jawab merchant yang membuatnya. Hak-hak konsumen sesuai peraturan perundang-undangan yang berlaku tetap berlaku. Aturan pembayaran Eman (bayar penuh di awal, tidak ada pembatalan atau refund untuk pesanan yang tidak diambil) tidak mengurangi kewajiban merchant menjual makanan yang aman.'],
  ]],
};
const INFO_EN = {
  privasi: ['Privacy Policy', [
    ['About this policy', 'Eman is a surplus food marketplace (leftover production that is still good) connecting shops (merchants) with buyers (customers). This policy explains what data we collect, what it is used for, who can see it, and your rights over it. By creating an account you agree to this policy. We aim to follow the personal data protection principles of Indonesian Law No. 27 of 2022 on Personal Data Protection.'],
    ['Customer data we store', ['Full name and email address.', 'Password, only in encrypted (hashed) form.', 'Order history: listing, quantity, amount paid, payment method, status, and the pickup QR and 6-digit code.', 'Your favorite shops and display language.', 'Messages you send to the admin, if any.']],
    ['Merchant data we store', ['Name of the person in charge, email, and encrypted password.', 'Shop data: business name, category, address, city, phone and WhatsApp numbers, opening hours per day, halal status and halal certificate number (if any), business permit number (NIB), Google Maps link, Instagram account, and storefront photo.', 'Payout bank account data: bank name, account holder, and account number.', 'Extra documents requested by the admin during verification, plus listing, sales, and admin conversation history.']],
    ['Data stored in your browser', 'To keep you logged in and remember your settings, Eman stores a session token and your language choice in the browser\'s local storage. Eman does not use advertising cookies or third-party ad trackers. Logging out removes the session token from the browser.'],
    ['What data is used for', ['Creating and securing accounts and verifying email.', 'Processing orders, payments, pickups, and marking orders that were not picked up.', 'Verifying shops and maintaining food safety, including halal status and allergens.', 'Helping you through Admin chat and handling complaints.', 'Showing sales data to merchants.', 'Preventing abuse and fraud, and meeting legal obligations.', 'Improving the service, for example through the reasons users give for deleting their account (stored without identity).']],
    ['Who can see your data', ['Customers: your name and email are visible to Eman admins. Merchants only see the name and details of orders placed at their shop, not your email.', 'Merchants: public shop information (name, category, address, opening hours, halal status, listings) is visible to all visitors. Legality data and documents are visible only to admins. Account numbers are partially masked even to admins.', 'Eman admins see data only as needed for verification, support and oversight. Passwords can never be seen by anyone.', 'We do not sell your personal data and do not share it for advertising. Data may be provided to authorities if required by law.']],
    ['Payments', 'Payment is made in full upfront through the available methods (QRIS, bank transfer, or debit/credit card). Eman does not store card numbers or PINs. The payment data we keep is only the method, amount, and payment status.'],
    ['Data security', ['Passwords are stored with a strong hash and cannot be read by the Eman team.', 'Login attempts and sensitive requests are rate-limited to prevent abuse.', 'Changing an email requires a verification code sent to the new email, a reason, and your current password.', 'Admin access is separate from user accounts and uses its own login.', 'No system is completely immune. If a data breach that puts you at risk occurs, we will notify you as required by applicable rules.']],
    ['How long data is kept', ['While your account is active.', 'After account deletion, personal data (name, email, password, favorites, conversations, shop and bank data) is deleted or anonymized.', 'Transaction records are kept without personal identity for bookkeeping, dispute resolution and legal obligations.', 'Account deletion reasons are kept without identity to improve the service.']],
    ['Your rights', ['View and update your name and password on the Profile page.', 'Change your email through code verification.', 'Delete your account and personal data via Delete account in Profile. An account cannot be deleted while there are orders still waiting for pickup.', 'Request a copy of your data, a correction, or withdraw consent by emailing halo@eman.id.']],
    ['Minors', 'Eman is intended for adult users. Minors should use Eman with the knowledge and supervision of a parent or guardian.'],
    ['Policy changes and contact', 'This policy may be updated. Important changes will be announced in Eman. Privacy questions can be sent to halo@eman.id or, for merchants, through Admin chat.'],
  ]],
  keamanan: ['Food safety', [
    ['Eman\'s principle', 'Eman is only for the day\'s leftover production that is still good and safe to eat, not stale or spoiled food. Food safety is a shared responsibility: merchants prepare and describe their food honestly, buyers store and eat it properly. As a platform, Eman verifies shops, requires key information, and may deactivate violating listings.'],
    ['Merchant duties: food fitness', ['Only sell food that is fit to eat: not stale, not moldy, with no off smell or taste, and no abnormal change in color or texture.', 'Do not sell food past the expiry date on its packaging, or with damaged, leaking or bulging packaging.', 'Do not sell food that has been served to, touched by, or returned by another buyer.', 'Do not sell prohibited products or products requiring permits you do not hold, including alcoholic drinks and materials that may not be distributed.', 'High-risk food (for example with meat, chicken, seafood, fresh milk, runny eggs or coconut milk) must be kept at a safe temperature and sold only if truly still safe.']],
    ['Hygiene and handling', ['Food handlers keep clean: wash hands, wear hair covering and gloves or clean utensils, and do not handle food while ill.', 'Equipment, containers and work areas are cleaned regularly.', 'Keep raw ingredients or food separate from cooked food to prevent cross-contamination.', 'Store food according to its type: a cool, dry room temperature for bread and dry cakes, a refrigerator for perishable products. Do not leave perishable food at room temperature too long (generally no more than 2 hours).', 'Use clean, food-grade packaging and close it tightly.']],
    ['Permits and business standards', 'Merchants are responsible for holding permits suited to their business, for example NIB, a home-industry processed food permit (PIRT) or BPOM distribution permit where required, and for meeting applicable food safety rules in Indonesia (including Law No. 18 of 2012 on Food). Eman may request extra documents during verification.'],
    ['Labeling and consume-by date', ['Every listing must state an honest "Safe to consume until" date and time, which must be after the pickup end time.', 'Packaging should preferably also show the product name, production date and consume-by date.', 'Buyers should eat the food before that time, or sooner if the food spoils easily.']],
    ['Allergens', ['Merchants must choose possible allergens: gluten (wheat), egg, milk, peanuts, soy, seafood, sesame, or "No allergens".', 'Add an allergen note if there is cross-contamination risk, for example the kitchen also processes peanuts.', 'Surprise Bag contents cannot be chosen by buyers. Buyers with serious allergies should choose a fixed-content product or ask the shop before buying.', 'Buyers are responsible for reading allergen information before paying. If in doubt, do not eat it.']],
    ['Halal', ['Every listing must be marked Halal or Non-halal.', 'Mark Halal only if the ingredients and production process are truly halal. Products with non-halal ingredients or whose halal status cannot be confirmed must be marked Non-halal.', 'Merchants with a halal certificate can enter its number in the shop profile. Incorrect halal information may lead to the listing or shop being deactivated.']],
    ['Tips for buyers', ['Pick up your order on time and bring your own bag or container if needed.', 'Check the food when you receive it: packaging, smell and appearance. If anything seems off, do not eat it and tell the shop right then.', 'Eat promptly or refrigerate perishable food. Do not leave it at room temperature or in a hot vehicle for too long.', 'Reheat food that is meant to be served warm until it is thoroughly hot.', 'Pregnant women, young children, the elderly and people with weak immunity should be extra careful and choose only food whose condition is clearly safe.']],
    ['Signs of unsafe food', 'Do not eat food that smells sour or rotten, is slimy, moldy, tastes off, has bulging or leaking packaging, or is past its consume-by time. It is better to throw it away than to risk getting sick.'],
    ['If something goes wrong', ['Stop eating the suspected food and keep its packaging.', 'If symptoms such as nausea, vomiting, diarrhea, rash or difficulty breathing appear, seek medical help immediately. For severe allergic reactions, call emergency services.', 'Report to Eman: merchants through Admin chat, customers by email to halo@eman.id with the order number and shop name.', 'Eman reviews reports, may ask the merchant for an explanation or evidence, and may deactivate a listing or a shop if a violation is proven.']],
    ['Eman\'s actions on violations', 'Listings that break the rules may be deactivated by an admin with a reason sent to the merchant. Shop verification may be revoked, and Eman may request extra documents or reject a shop application. Serious or repeated violations may lead to account closure.'],
    ['Limits of responsibility', 'Eman is an intermediary platform. The quality, halal status and safety of food are the responsibility of the merchant who makes it. Consumer rights under applicable laws remain in force. Eman\'s payment rules (pay in full upfront, no cancellation or refund for orders not picked up) do not reduce a merchant\'s duty to sell safe food.'],
  ]],
};
function pageInfo(slug) {
  if (slug === 'kontak') {
    const m = S.user && S.user.role === 'merchant';
    app.innerHTML = `<div class="wrap"><section style="max-width:720px"><h2>Hubungi kami</h2>
      <div class="panel"><h3>Merchant</h3><p>Kirim aduan atau pertanyaan langsung ke admin lewat <a href="#/support">Chat admin</a>${m ? '' : ' (perlu masuk sebagai merchant)'}. Pertanyaan umum ada di <a href="#/faq-merchant">FAQ merchant</a>.</p></div>
      <div class="panel" style="margin-top:14px"><h3>Customer</h3><p>Kirim email ke <b>halo@eman.id</b> dengan menyebut nomor pesananmu. Ingat: pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan.</p></div></section></div>`;
    return;
  }
  const it = ((window.__lang === 'en' ? INFO_EN : INFO_ID)[slug]) || INFO[slug]; if (!it) return go('/');
  const body = (b) => (Array.isArray(b) ? `<ul class="infol">${b.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p style="margin-bottom:0">${esc(b)}</p>`);
  app.innerHTML = `<div class="wrap"><section style="max-width:760px"><h2>${it[0]}</h2>${it[1].map((x) => `<div class="panel" style="margin-bottom:12px"><h3>${x[0]}</h3>${body(x[1])}</div>`).join('')}</section></div>`;
}

function pageBrowse() {
  const tile = (k, v) => `<a class="card tilecat" href="#/discover" data-cat="${k}"><div class="thumb" style="height:120px">${img(k.length + 3, 400, 240, k === 'bakery' ? 'bakery,bread' : 'food,snack')}</div><b>${v}</b></a>`;
  app.innerHTML = `<div class="wrap"><section><h2>Cari</h2><p class="muted">Pilih kategori atau cari nama toko dan listing.</p>
    <div class="row" style="margin:14px 0"><input id="bq" placeholder="Cari listing atau merchant" style="flex:1;min-width:220px"><button class="btn fill" id="bgo">Cari</button></div>
    <h3>Kategori</h3><div class="grid">${Object.entries(CAT).map(([k, v]) => tile(k, v)).join('')}</div>
    <h3 style="margin-top:22px">Jenis penawaran</h3><div class="grid">${Object.entries(KIND).map(([k, v]) => `<a class="card tilecat" href="#/discover" data-kind="${k}"><b>${v}</b><span class="muted">${k === 'surprise' ? 'Blind box, isi kejutan.' : 'Isi dan harga normal jelas.'}</span></a>`).join('')}</div></section></div>`;
  const st = () => pageDiscover.st || (pageDiscover.st = { q: '', cat: '', kind: '' });
  const go2 = (patch) => { Object.assign(st(), { q: '', cat: '', kind: '' }, patch); location.hash = '#/discover'; };
  $('#bgo').onclick = () => go2({ q: $('#bq').value.trim() });
  $('#bq').onkeydown = (e) => { if (e.key === 'Enter') $('#bgo').click(); };
  app.querySelectorAll('[data-cat]').forEach((a) => (a.onclick = () => go2({ cat: a.dataset.cat })));
  app.querySelectorAll('[data-kind]').forEach((a) => (a.onclick = () => go2({ kind: a.dataset.kind })));
}

async function pageFavorites() {
  if (!S.user) { app.innerHTML = '<div class="wrap"><div class="empty"><h2>Favorit</h2><p>Masuk untuk menyimpan toko favoritmu.</p><button class="btn fill" id="fl">Masuk</button></div></div>'; $('#fl').onclick = () => authModal('login', () => route()); return; }
  if (S.user.role !== 'customer') { app.innerHTML = '<div class="wrap"><div class="empty"><h2>Favorit</h2><p>Favorit hanya untuk akun customer.</p></div></div>'; return; }
  loading();
  const [{ shops }, { boxes }] = await Promise.all([api('/favorites'), api('/boxes')]);
  const by = (id) => boxes.filter((b) => b.merchant_id === id);
  app.innerHTML = `<div class="wrap"><section><h2>Toko favorit</h2>${shops.length ? shops.map((m) => { const list = by(m.id); return `<div style="margin:0 0 30px"><div class="row" style="justify-content:space-between;margin-bottom:12px"><div><h3 style="margin:0">${esc(m.shop_name)}</h3><span class="muted">${CAT[m.category] || ''}${m.city ? ' &middot; ' + esc(m.city) : ''}</span></div></div>
    ${list.length ? `<div class="grid">${list.map((b) => boxCard(b)).join('')}</div>` : '<div class="empty" style="padding:18px"><p style="margin:0">Belum ada listing tersedia dari toko ini.</p></div>'}</div>`; }).join('')
    : '<div class="empty"><h3>Belum ada favorit</h3><p>Ketuk ikon hati pada listing untuk menyimpan tokonya di sini.</p><a class="btn fill" href="#/discover">Jelajahi</a></div>'}</section></div>`;
}

async function pageProfile() {
  if (!S.user) { app.innerHTML = '<div class="wrap"><div class="empty"><h2>Profil</h2><p>Masuk atau daftar untuk melihat profilmu.</p><button class="btn fill" id="pl">Masuk</button> <button class="btn" id="ps">Daftar</button></div></div>'; $('#pl').onclick = () => authModal('login', () => route()); $('#ps').onclick = () => authModal('signup', () => route()); return; }
  loading();
  const isM = S.user.role === 'merchant';
  const orders = S.user.role === 'customer' ? (await api('/orders')).orders : [];
  const n = (st) => orders.filter((o) => o.status === st).length;
  const other = isM ? 'customer' : 'merchant';
  app.innerHTML = `<div class="wrap"><section style="max-width:720px"><h2>Profil</h2>
    <form class="panel" id="acf" novalidate><h3>Data akun</h3>
      <p class="muted" style="margin-top:0">Akun ${S.user.role}${isM ? '. Data tokomu diubah di tab Profil toko.' : ''}</p>
      <label for="a-name">${isM ? 'Nama penanggung jawab' : 'Nama lengkap'}</label><input id="a-name" value="${esc(S.user.name)}" autocomplete="name">
      <label for="a-email">Email</label>
      <div class="row" style="flex-wrap:nowrap"><input id="a-email" type="email" value="${esc(S.user.email)}" readonly aria-readonly="true" style="background:var(--cream)"><button type="button" class="btn" id="ec-open" style="white-space:nowrap">Ganti email</button></div>
      <div id="ec" class="panel" hidden style="margin-top:12px;background:var(--cream)"></div>
      <details style="margin-top:12px"><summary><b>Ganti kata sandi</b> (opsional)</summary>
        ${pwField('a-new', 'Kata sandi baru', 'new-password')}<span class="muted">Minimal 8 karakter.</span>${pwField('a-new2', 'Ulangi kata sandi baru', 'new-password')}</details>
      <div id="a-cur" hidden>${pwField('a-pass', 'Kata sandi saat ini (wajib untuk ganti kata sandi)', 'current-password')}</div>
      <div class="err" id="a-err" role="alert"></div>
      <button class="btn fill" type="submit" style="margin-top:12px">Simpan perubahan</button></form>
    ${isM ? `<div class="panel" style="margin-top:14px"><h3>Profil toko</h3><p>Alamat, jam buka, izin usaha, halal, dan rekening. Jika tokomu sudah terverifikasi lalu kamu mengubah datanya, admin akan memverifikasi ulang dan listing tidak tampil sampai disetujui.</p><a class="btn" href="#/merchant" id="to-prof">Edit profil toko</a></div>` : ''}
    ${S.user.role === 'customer' ? `<div class="panel" style="margin-top:14px"><h3 style="margin-bottom:16px">Ringkasan pesanan</h3><div class="row" style="gap:10px"><span class="pill">${orders.filter((o) => ['paid', 'picked_up', 'no_show'].includes(o.status)).length} total</span><span class="pill ok">${n('picked_up')} sudah diambil</span><span class="pill">${n('paid')} menunggu diambil</span><span class="pill bad">${n('no_show')} hangus</span></div><p style="margin:22px 0 0"><a class="pill-link" href="#/orders">Lihat semua pesanan &rarr;</a></p></div>` : ''}
    ${S.user.role === 'customer' ? `<div class="panel" style="margin-top:14px"><h3>${L('Lokasi', 'Location')}</h3><p style="margin:0 0 10px">${S.user.location ? '&#128205; ' + esc(S.user.location.label || S.user.location.city) : L('Belum diatur. Atur lokasi agar makanan terdekat tampil lebih dulu.', 'Not set. Set a location to see the nearest food first.')}</p><button type="button" class="btn" id="loc-edit">${S.user.location ? L('Ubah lokasi', 'Change location') : L('Atur lokasi', 'Set location')}</button>
      <p class="muted" style="margin:14px 0 0">${L('Pengiriman ke alamat: segera hadir.', 'Delivery: coming soon.')}</p>
      <label class="chk" style="display:flex;gap:8px;align-items:center;margin-top:14px"><input type="checkbox" id="rem-pk" ${S.user.remind_pickup ? 'checked' : ''}> ${L('Ingatkan jadwal pickup pesananku', 'Remind me about my pickup times')}</label></div>` : ''}
    ${S.user.role === 'customer' ? `<div class="panel" style="margin-top:14px"><h3>${L('Preferensi makanan', 'Food preferences')}</h3><p class="muted" style="margin:0 0 10px">${L('Pilih jenis makanan favoritmu. Penawaran yang cocok tampil lebih dulu di Jelajahi.', 'Pick your favourite food types. Matching offers show first in Discover.')}</p>
      <div class="row" id="prefs" style="gap:14px">${Object.entries(CAT).map(([k, v]) => `<label class="chk" style="display:flex;gap:6px;align-items:center;margin:0"><input type="checkbox" data-pc="${k}" ${(S.user.pref_categories || []).includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</div></div>
    <div class="panel" style="margin-top:14px" id="strike-box"><h3>${L('Strike pickup', 'Pickup strikes')}</h3>
      <p style="margin:0 0 8px"><span class="pill ${S.user.strikes ? 'bad' : 'ok'}" id="strike-n">${S.user.strikes || 0} / ${S.user.strike_limit || 3} strike</span></p>
      <p class="muted" style="margin:0">${L('Strike dicatat setiap kali pesanan yang sudah dibayar tidak diambil sampai jendela pickup tutup (uang hangus). Strike hanya dicatat dan tidak ada denda tambahan.', 'A strike is recorded each time a paid order is not picked up before the pickup window closes (money forfeited). Strikes are only recorded; there are no extra fines.')}</p></div>` : ''}
    <div class="panel" style="margin-top:14px"><h3>Hapus akun</h3><p class="muted" style="margin:0 0 12px">Hapus akun dan data pribadimu dari Eman. Tindakan ini tidak bisa dibatalkan.</p><button type="button" class="btn danger" id="del-open">Hapus akun saya</button></div>
    <div class="panel" style="margin-top:14px"><h3>Bahasa</h3><p class="muted" style="margin:0 0 10px">Pilih bahasa tampilan situs.</p><div class="row" id="langs">
      <button type="button" class="btn ${window.__lang === 'id' ? 'fill' : ''}" data-lang="id" aria-pressed="${window.__lang === 'id'}">Indonesia</button>
      <button type="button" class="btn ${window.__lang === 'en' ? 'fill' : ''}" data-lang="en" aria-pressed="${window.__lang === 'en'}">English</button></div></div>
    <div class="panel" style="margin-top:14px"><h3>Aturan Eman</h3><p style="margin:0">Bayar penuh di awal, tanpa reservasi, tanpa pembatalan atau refund. Pesanan yang tidak diambil sampai jendela pickup tutup akan hangus. <a href="#/info/syarat">Baca selengkapnya</a></p></div>
    <div class="row" style="margin-top:16px"><button class="btn" id="po">Keluar</button></div></section></div>`;
  bindEyes(app);
  $('#del-open').onclick = deleteAccountDialog;
  const le = $('#loc-edit'); if (le) le.onclick = () => locationDialog({ onDone: () => pageProfile() });
  document.querySelectorAll('[data-pc]').forEach((c) => (c.onchange = async () => {
    const cats = [...document.querySelectorAll('[data-pc]:checked')].map((x) => x.dataset.pc);
    try { await api('/auth/preferences', { method: 'PUT', body: { categories: cats } }); S.user.pref_categories = cats; toast(L('Preferensi disimpan.', 'Preferences saved.')); } catch (er) { toast(er.message); }
  }));
  const rk = $('#rem-pk'); if (rk) rk.onchange = async (e) => { try { await api('/auth/profile', { method: 'PUT', body: { remind_pickup: e.target.checked } }); S.user.remind_pickup = e.target.checked ? 1 : 0; toast(e.target.checked ? L('Pengingat diaktifkan.', 'Reminders on.') : L('Pengingat dimatikan.', 'Reminders off.')); } catch (er) { toast(er.message); } };
  document.querySelectorAll('#langs [data-lang]').forEach((b) => (b.onclick = () => { if (b.dataset.lang !== window.__lang) window.setLang(b.dataset.lang); }));
  $('#a-new').oninput = () => { $('#a-cur').hidden = !$('#a-new').value; };
  $('#ec-open').onclick = () => {
    const box = $('#ec'); box.hidden = !box.hidden; if (box.hidden) return;
    box.innerHTML = `<h3 style="margin-top:0">Ganti email</h3><p class="muted" style="margin-top:0">Kami mengirim kode 6 digit ke email baru untuk memastikan itu milikmu.</p>
      <label for="ec-new">Email baru</label><input id="ec-new" type="email" autocomplete="off">
      <label for="ec-why">Alasan mengganti email (wajib)</label><input id="ec-why" placeholder="Contoh: email lama sudah tidak dipakai">
      ${pwField('ec-pass', 'Kata sandi saat ini', 'current-password')}
      <div class="err" id="ec-err" role="alert"></div><button type="button" class="btn fill" id="ec-send" style="margin-top:10px">Kirim kode verifikasi</button>`;
    bindEyes(box);
    $('#ec-send').onclick = async () => {
      $('#ec-err').textContent = '';
      try {
        const nm = $('#ec-new').value.trim();
        const r = await api('/auth/email-change', { method: 'POST', body: { new_email: nm, reason: $('#ec-why').value.trim(), current_password: $('#ec-pass').value } });
        box.innerHTML = `<h3 style="margin-top:0">Masukkan kode</h3><p class="muted" style="margin-top:0">${esc(r.message)} Berlaku 10 menit.<br><i>Mode pengembangan: belum ada layanan email, jadi kodenya tampil di terminal tempat <b>npm run dev</b> berjalan.</i></p>
          <label for="ec-code">Kode 6 digit</label><input id="ec-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456">
          <div class="err" id="ec-err" role="alert"></div><button type="button" class="btn fill" id="ec-ok" style="margin-top:10px">Verifikasi dan ganti email</button>`;
        $('#ec-ok').onclick = async () => {
          try { const v = await api('/auth/email-change/confirm', { method: 'POST', body: { code: $('#ec-code').value.trim() } }); await loadMe(); renderNav(); toast(v.message); pageProfile(); }
          catch (er) { $('#ec-err').textContent = er.message; }
        };
      } catch (er) { $('#ec-err').textContent = er.message; }
    };
  };
  $('#acf').onsubmit = async (e) => {
    e.preventDefault(); $('#a-err').textContent = '';
    try {
      const r = await api('/auth/profile', { method: 'PUT', body: { name: $('#a-name').value.trim(), current_password: $('#a-pass').value, new_password: $('#a-new').value, new_password_confirm: $('#a-new2').value } });
      await loadMe(); renderNav(); toast(r.message); pageProfile();
    } catch (er) { $('#a-err').textContent = er.message; }
  };
  const to = $('#to-prof'); if (to) to.onclick = () => { pageMerchant.tab = 'profile'; };
  $('#po').onclick = () => confirmLogout(() => { setSession(null); saveSessions({}); toast('Kamu sudah keluar.'); if ((location.hash || '#/') === '#/') route(); else location.hash = '#/'; });
}

function pageMerchantFaq() {
  if (needMerchant()) return;
  app.innerHTML = `<div class="wrap" style="max-width:820px"><section><h2>FAQ merchant</h2><p class="muted">Pertanyaan yang sering ditanyakan merchant Eman. Belum menemukan jawabannya? <a href="#/support">Tanya admin</a>.</p>
    <div style="margin-top:16px">${MFAQ.map((f) => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div></section></div>`;
}

// ---------- router ----------
async function route() {
  renderNav();
  const [, a, b] = (location.hash.slice(1) || '/').split('/');
  clearInterval(window.__poll);
  const key = (a || 'home') + '/' + (b || '');
  if (app.dataset.page !== key) { app.dataset.page = key; window.scrollTo(0, 0); app.classList.remove('fade'); void app.offsetWidth; app.classList.add('fade'); }
  try {
    if (!a) await pageLanding();
    else if (a === 'products') await pageProducts();
    else if ((a === 'discover' || a === 'box') && S.user && S.user.role === 'merchant') go('/products');
    else if (a === 'discover') await pageDiscover();
    else if (a === 'box') await pageBox(b);
    else if (a === 'orders') await (b ? pageOrder(b) : pageOrders());
    else if (a === 'cart') await pageCart();
    else if (a === 'pay') await pagePay(b);
    else if (a === 'impact') await pageImpact();
    else if (a === 'notifications') await pageNotifications();
    else if (a === 'merchant') { await loadMe(); await pageMerchant(); }
    else if (a === 'admin') location.replace('/admin');
    else if (a === 'support') await pageSupport(b);
    else if (a === 'faq-merchant') pageMerchantFaq();
    else if (a === 'info') pageInfo(b);
    else if (a === 'browse') go('/discover');
    else if (a === 'favorites') await pageFavorites();
    else if (a === 'profile') await pageProfile();
    else go('/');
  } catch (e) { fail(e); }
}
$('#f-merchant').onclick = () => authModal('signup', undefined, 'merchant');
window.addEventListener('hashchange', route);
loadMe().then(route);
