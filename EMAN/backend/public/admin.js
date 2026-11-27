/* Eman Admin: halaman terpisah untuk admin platform */
const $ = (s) => document.querySelector(s);
const root = $('#root');
const rp = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAT = { bakery: 'Bakery', jajanan_pasar: 'Jajanan pasar', lainnya: 'Lainnya' };
const HALAL = { halal: 'Halal', non_halal: 'Non-halal' };
const KIND = { surprise: 'Surprise Bag', fixed: 'Produk isi pasti' };
const ALG = { gluten: 'Gluten', telur: 'Telur', susu: 'Susu', kacang: 'Kacang', kedelai: 'Kedelai', seafood: 'Seafood', wijen: 'Wijen', tidak_ada: 'Tidak ada' };
const DAYS = { senin: 'Sen', selasa: 'Sel', rabu: 'Rab', kamis: 'Kam', jumat: 'Jum', sabtu: 'Sab', minggu: 'Min' };
const ST = { paid: ['Siap diambil', ''], picked_up: ['Selesai', 'ok'], no_show: ['No-show', 'bad'], pending: ['Menunggu bayar', ''], expired: ['Kedaluwarsa', 'bad'] };
const KEY = 'eman_admin_token';
let token = null, admin = null, view = 'ringkasan';
try { token = localStorage.getItem(KEY); } catch {}

async function api(path, opt = {}) {
  const res = await fetch('/api' + path, { method: opt.method || 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) { if (res.status === 401 || res.status === 403) { if (token) logout(false); } throw new Error(d.error || 'Terjadi kesalahan.'); }
  return d;
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 3500); }
function confirmBox(title, text, yes, onYes) {
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<div class="mdl" role="alertdialog" aria-modal="true"><h3>${esc(title)}</h3><p class="muted" style="margin-top:0">${esc(text)}</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="cb-no">Batal</button><button class="btn fill" id="cb-yes">${esc(yes)}</button></div></div>`;
  document.body.appendChild(ov); const c = () => ov.remove();
  ov.querySelector('#cb-no').onclick = c; ov.onclick = (e) => { if (e.target === ov) c(); }; ov.querySelector('#cb-yes').onclick = () => { c(); onYes(); };
}
function logout(render = true) { token = null; admin = null; try { localStorage.removeItem(KEY); } catch {} if (render) showLogin(); }

const EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.1 18.1 0 0 1 5.1-5.9M9.9 4.2A9.7 9.7 0 0 1 12 4c6.4 0 10 7 10 7a18.2 18.2 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/></svg>';

function showLogin(err = '') {
  root.innerHTML = `<div class="login"><div class="box"><div class="brand" style="font-size:34px">eman <span class="tag" style="vertical-align:middle">admin</span></div>
    <p class="muted">Halaman khusus pengelola platform Eman.</p>
    <form id="lf" novalidate><label for="e">Email</label><input id="e" type="email" autocomplete="username">
      <label for="p">Kata sandi</label><div class="pw"><input id="p" type="password" autocomplete="current-password"><button type="button" class="eye" id="eye" aria-label="Tampilkan kata sandi">${EYE}</button></div>
      ${err ? `<div class="err" role="alert">${esc(err)}</div>` : ''}<button class="btn fill big" style="width:100%;margin-top:16px">Masuk</button></form>
    <p class="muted" style="margin-bottom:0"><a class="back" href="/"><span class="bi" aria-hidden="true">&larr;</span>Kembali ke website Eman</a></p></div></div>`;
  $('#eye').onclick = () => { const i = $('#p'); const s = i.type === 'password'; i.type = s ? 'text' : 'password'; $('#eye').innerHTML = s ? EYE_OFF : EYE; };
  $('#lf').onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      const d = await api('/auth/login', { method: 'POST', body: { email: $('#e').value.trim(), password: $('#p').value } });
      if (d.user.role !== 'admin') throw new Error('Akun ini bukan admin.');
      token = d.token; admin = d.user; try { localStorage.setItem(KEY, token); } catch {}
      start();
    } catch (er) { showLogin(er.message); }
  };
}

const NAV = [['ringkasan', 'Ringkasan'], ['verifikasi', 'Verifikasi merchant'], ['pesan', 'Pesan & aduan'], ['merchant', 'Merchant aktif'], ['transaksi', 'Transaksi'], ['ulasan', 'Ulasan'], ['listing', 'Listing'], ['pelanggan', 'Data customer']];
async function start() {
  try { const d = await api('/auth/me'); if (d.user.role !== 'admin') return logout(); admin = d.user; } catch { return showLogin(); }
  root.innerHTML = `<div class="shell"><aside class="side"><a class="brand" href="/admin">eman</a><small>Admin</small><nav id="nav" style="display:contents"></nav>
    <button class="nav-i out" id="out">Keluar</button></aside><main class="main" id="main"></main></div>`;
  $('#out').onclick = () => confirmBox('Keluar dari akun admin?', 'Apakah kamu yakin ingin keluar?', 'Ya, keluar', () => logout());
  await render();
}
const seenKey = 'eman_admin_seen_listing';
const seenListing = () => { try { return parseInt(localStorage.getItem(seenKey), 10) || 0; } catch { return 0; } };
async function badge() {
  try {
    const [s, u] = await Promise.all([api('/admin/stats?after_listing=' + seenListing()), api('/support/unread')]);
    return { verifikasi: s.merchants_pending, pesan: u.unread, listing: s.listings_new, maxId: s.listing_max_id };
  } catch { return {}; }
}
async function render(v = view) {
  if (v !== view) { VIEWS.tid = null; VIEWS.lm = null; }
  view = v;
  clearInterval(window.__poll);
  const bd = await badge();
  // membuka tab Listing = semua listing yang ada dianggap sudah dilihat (badge hilang)
  if (view === 'listing' && bd.maxId !== undefined) { try { localStorage.setItem(seenKey, String(bd.maxId)); } catch {} bd.listing = 0; }
  $('#nav').innerHTML = NAV.map((n) => `<button class="nav-i ${view === n[0] ? 'on' : ''}" data-v="${n[0]}">${n[1]}${bd[n[0]] ? `<span class="cnt">${bd[n[0]]}</span>` : ''}</button>`).join('');
  document.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => render(b.dataset.v)));
  const main = $('#main');
  try { main.innerHTML = await VIEWS[view](); BIND[view] && BIND[view](); } catch (e) { main.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

const link = (u, t) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t || u)}</a>` : '-');
const detail = (m) => `<details style="margin-top:10px"><summary>Lihat data lengkap</summary><div class="kv">
  <span>Pemilik</span><b>${esc(m.owner_name)} (${esc(m.email)})</b><span>Alamat</span><b>${esc(m.address)}, ${esc(m.city)}</b>
  <span>Telepon</span><b>${esc(m.phone)}${m.whatsapp ? ' / WA ' + esc(m.whatsapp) : ''}</b>
  <span>Jam buka</span><b>${(m.open_days || []).map((d) => { const h = (m.open_hours || {})[d]; return `${DAYS[d]} ${h ? esc(h.open) + '&ndash;' + esc(h.close) : esc(m.open_time) + '&ndash;' + esc(m.close_time)}`; }).join('<br>')}</b>
  <span>Status halal</span><b>${HALAL[m.halal_status] || '-'}${m.halal_cert_no ? ' (sertifikat ' + esc(m.halal_cert_no) + ')' : ''}</b><span>NIB</span><b>${esc(m.business_license)}</b>
  <span>Google Maps</span><b>${link(m.maps_url)}</b><span>Instagram</span><b>${m.social_url ? link('https://instagram.com/' + m.social_url, '@' + m.social_url) : '-'}</b>
  <span>Foto toko</span><b>${m.storefront_photo_url ? `<a href="${esc(m.storefront_photo_url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(m.storefront_photo_url)}" alt="Foto tampak depan toko" class="adm-photo" onerror="this.replaceWith('Foto tidak ditemukan')"></a>` : '-'}</b>
  <span>Rekening</span><b>${esc(m.bank_name)} a.n. ${esc(m.bank_account_name)} ${esc(m.bank_account_number)}</b>
  ${(m.docs || []).length ? `<span>Dokumen tambahan</span><b>${m.docs.map((d) => `<a href="${esc(d.path)}" target="_blank" rel="noopener noreferrer">${esc(d.label)}</a>`).join('<br>')}</b>` : ''}</div></details>`;
const mcard = (m, ok, returned) => `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><div><b>${esc(m.shop_name)}</b> <span class="muted">${CAT[m.category] || ''} &middot; ${esc(m.city)}</span>
  ${returned ? `<span class="pill bad" style="margin-left:6px">${m.review_status === 'needs_docs' ? 'Menunggu dokumen tambahan' : 'Ditolak, menunggu perbaikan'}</span>` : ''}</div>
  ${returned ? '' : ok ? `<button class="btn" data-ver="${m.id}" data-ok="0">Cabut verifikasi</button>`
    : `<div class="row" style="gap:8px"><button class="btn fill" data-ver="${m.id}" data-ok="1">Setujui</button><button class="btn" data-rev="need_docs" data-id="${m.id}">Minta dokumen tambahan</button><button class="btn bad" data-rev="reject" data-id="${m.id}">Tidak disetujui</button></div>`}</div>
  ${returned ? `<div class="notice" style="margin-top:10px"><b>Alasan:</b> ${esc(m.review_note || '-')}${(m.review_docs || []).length ? `<br><b>Dokumen diminta:</b> ${m.review_docs.map(esc).join(', ')}` : ''}</div>` : ''}${detail(m)}</div>`;

const VIEWS = {
  async ringkasan() {
    const s = await api('/admin/stats'); const o = (await api('/admin/orders')).orders.slice(0, 6);
    const st = (n, l, w) => `<div class="stat ${w ? 'warn' : ''}"><b>${n}</b><span>${l}</span></div>`;
    return `<div class="top"><h2>Ringkasan platform</h2></div>
      <div class="stats">${st(s.merchants_pending, 'Merchant menunggu verifikasi', s.merchants_pending > 0)}${st(s.merchants_verified, 'Merchant aktif')}${st(s.merchants_incomplete, 'Merchant belum lengkap data')}${st(s.customers, 'Customer terdaftar')}
        ${st(s.listings_active, 'Listing aktif')}${st(s.orders_total, 'Total pesanan')}${st(s.orders_waiting, 'Menunggu pickup')}${st(s.orders_picked_up, 'Pickup selesai')}${st(s.orders_no_show, 'No-show')}
        ${st(rp(s.revenue), 'Total nilai transaksi')}${st(rp(s.forfeited), 'Dana hangus (no-show)')}</div>
      <h3>Pesanan terbaru</h3>${ordersTable(o)}`;
  },
  async verifikasi() {
    const tab = VIEWS.vf || 'pending';
    const r = await api('/admin/merchants' + (tab === 'returned' ? '?status=returned' : ''));
    VIEWS.docOpts = r.doc_options || [];
    const p = r.merchants;
    return `<h2>Verifikasi merchant</h2><p class="muted">Periksa data dan bukti usaha. Setujui, minta dokumen tambahan, atau tolak dengan alasan yang jelas. Merchant hanya bisa membuat listing setelah disetujui.</p>
      <div class="tabs">${[['pending', 'Menunggu diperiksa'], ['returned', 'Menunggu perbaikan merchant']].map((k) => `<button data-vf="${k[0]}" class="${tab === k[0] ? 'on' : ''}">${k[1]}</button>`).join('')}</div>
      ${p.map((m) => mcard(m, false, tab === 'returned')).join('') || `<p class="empty">${tab === 'returned' ? 'Tidak ada merchant yang menunggu perbaikan.' : 'Tidak ada antrean verifikasi.'}</p>`}`;
  },
  async merchant() {
    const v = (await api('/admin/merchants?status=verified')).merchants;
    return `<h2>Merchant aktif (${v.length})</h2>${v.map((m) => mcard(m, true)).join('') || '<p class="empty">Belum ada merchant aktif.</p>'}`;
  },
  async pesan() {
    if (VIEWS.tid) return thread(VIEWS.tid);
    const f = VIEWS.tf || 'open';
    const t = (await api('/support/tickets?status=' + f)).tickets;
    return `<h2>Pesan dan aduan</h2><p class="muted">Pertanyaan, aduan, dan komplain dari merchant maupun customer.</p>
      <div class="tabs">${[['open', 'Terbuka'], ['resolved', 'Selesai']].map((k) => `<button data-tf="${k[0]}" class="${f === k[0] ? 'on' : ''}">${k[1]}</button>`).join('')}</div>
      ${t.map((x) => `<div class="card" style="margin-bottom:10px;cursor:pointer" data-t="${x.id}" tabindex="0" role="button"><div class="row" style="justify-content:space-between"><b>${esc(x.subject)}</b>${x.unread_admin ? '<span class="pill" style="background:var(--gold)">Pesan baru</span>' : ''}</div>
        <span class="muted">${x.user_role === 'customer' ? 'Customer: ' : 'Merchant: '}${esc(x.shop_name || x.user_name)} &middot; ${TCAT[x.category] || ''} &middot; ${when(x.updated_at)}</span><span class="muted">${esc((x.last_message || '').slice(0, 110))}</span></div>`).join('') || '<p class="empty">Tidak ada percakapan.</p>'}`;
  },
  async transaksi() {
    const f = VIEWS.f || '';
    const o = (await api('/admin/orders' + (f ? '?status=' + f : ''))).orders;
    const late = (await api('/admin/payments?status=paid_late')).payments;
    const lateBox = late.length ? `<div class="notice" style="margin:10px 0"><b>Perlu penanganan manual (${late.length}):</b> uang masuk setelah tagihan kedaluwarsa dan pesanan tidak bisa dipulihkan. Refund lewat dashboard Xendit.<br>${late.map((p) => `${esc(p.customer_name)} &middot; ${esc(p.shop_name)} &middot; ${rp(p.paid_amount || p.amount)} &middot; <span class="muted">${esc(p.group_id)}</span>`).join('<br>')}</div>` : '';
    return `<h2>Transaksi</h2>${lateBox}<div class="tabs">${[['', 'Semua'], ['pending', 'Menunggu bayar'], ['paid', 'Siap diambil'], ['picked_up', 'Selesai'], ['no_show', 'No-show']].map((k) => `<button data-f="${k[0]}" class="${f === k[0] ? 'on' : ''}">${k[1]}</button>`).join('')}</div>${ordersTable(o)}`;
  },
  async ulasan() {
    const r = (await api('/admin/reviews')).reviews;
    return `<h2>Ulasan</h2><p class="muted">Hapus ulasan yang melanggar aturan (kata kasar, data pribadi, iklan).</p>${r.length ? `<div class="scroll"><table><tr><th>Waktu</th><th>Toko</th><th>Customer</th><th>Bintang</th><th>Komentar</th><th></th></tr>${r.map((x) => `<tr><td>${new Date(x.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(x.shop_name)}</td><td>${esc(x.customer_name)}</td><td>${'★'.repeat(x.rating)}</td><td>${esc(x.comment || '-')}</td><td><button class="btn" data-rvdel="${x.id}">Hapus</button></td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada ulasan.</p>'}`;
  },
  async pelanggan() {
    const q = VIEWS.cq || '';
    const [d, del] = await Promise.all([api('/admin/customers' + (q ? '?q=' + encodeURIComponent(q) : '')), api('/admin/deletions')]);
    const REASON = { jarang_dipakai: 'Jarang memakai Eman', tidak_ada_listing: 'Listing/pembeli kurang', harga_kurang: 'Harga/pemasukan kurang', pindah_layanan: 'Pindah layanan lain', sulit_dipakai: 'Sulit dipakai', masalah_pesanan: 'Masalah pesanan', privasi: 'Khawatir privasi', toko_tutup: 'Toko tutup', lainnya: 'Lainnya' };
    const dd = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
    return `<h2>Data customer</h2><p class="muted">Data akun dan aktivitas pembelian customer. Kata sandi dan data sensitif lainnya tidak ditampilkan. ${d.deleted} akun customer sudah dihapus.</p>
      <div class="row" style="margin:12px 0"><input id="cq" placeholder="Cari nama atau email" value="${esc(q)}" style="max-width:320px"><button class="btn" id="cqb">Cari</button></div>
      ${d.customers.length ? `<div class="scroll"><table><tr><th>#</th><th>Nama</th><th>Email</th><th>Bergabung</th><th>Pesanan</th><th>Diambil</th><th>Hangus</th><th>Strike</th><th>Total belanja</th><th>Pesanan terakhir</th><th></th></tr>${d.customers.map((c) => `<tr><td>${c.id}</td><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td>${dd(c.created_at)}</td><td>${c.orders}</td><td>${c.picked_up}</td><td>${c.no_show}</td><td><span class="pill ${c.strikes >= 3 ? 'bad' : c.strikes ? '' : 'ok'}">${c.strikes}</span></td><td>${rp(c.spent)}</td><td>${dd(c.last_order)}</td><td><button class="btn" data-cd="${c.id}">Detail</button></td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada customer.</p>'}
      <h3 style="margin-top:30px">Alasan pengguna menghapus akun</h3>
      ${del.deletions.length ? `<div class="row" style="margin-bottom:10px">${Object.entries(del.counts).map(([k, v]) => `<span class="pill">${REASON[k] || k}: ${v}</span>`).join('')}</div>
        <div class="scroll"><table><tr><th>Tanggal</th><th>Peran</th><th>Alasan</th><th>Keterangan</th></tr>${del.deletions.map((x) => `<tr><td>${dd(x.created_at)}</td><td>${esc(x.role)}</td><td>${REASON[x.reason] || esc(x.reason)}</td><td>${esc(x.detail || '-')}</td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada akun yang dihapus.</p>'}`;
  },
  async listing() {
    const hidden = (x) => (!x.active ? '' : !x.shop_verified ? 'toko belum/sedang diverifikasi' : x.stock <= 0 ? 'stok habis' : new Date(x.pickup_end) <= Date.now() ? 'jam pickup sudah lewat' : '');
    const all = (await api('/admin/boxes')).boxes;
    const shops = new Map();
    all.forEach((x) => { const e = shops.get(x.merchant_id) || { id: x.merchant_id, name: x.shop_name, list: [] }; e.list.push(x); shops.set(x.merchant_id, e); });
    const cur = VIEWS.lm && shops.get(VIEWS.lm);
    if (!cur) {
      VIEWS.lm = null;
      return `<h2>Listing</h2><p class="muted">Pilih toko untuk melihat listing-nya. Nonaktifkan listing yang melanggar aturan, misalnya deskripsi menyesatkan atau info halal dan alergen tidak benar.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px">${[...shops.values()].map((m) => { const on = m.list.filter((x) => x.active).length;
          return `<button class="panel shopbtn" data-shop="${m.id}" style="text-align:left;cursor:pointer"><b style="font-size:18px">${esc(m.name)}</b><br><span class="muted">${m.list.length} listing &middot; ${on} aktif</span>${m.list[0].shop_verified ? '' : '<br><span class="pill bad" style="margin-top:6px">Belum diverifikasi: listing tersembunyi</span>'}</button>`; }).join('') || '<p class="empty">Belum ada listing.</p>'}</div>`;
    }
    return `<a class="back" href="#" id="lback"><span class="bi" aria-hidden="true">&larr;</span>Semua toko</a><h2 style="margin-top:10px">${esc(cur.name)}</h2><p class="muted">${cur.list.length} listing. Nonaktifkan yang melanggar aturan.</p>
      <div class="scroll"><table><tr><th>Listing</th><th>Jenis</th><th>Harga</th><th>Sisa</th><th>Pickup</th><th>Halal</th><th>Alergen</th><th>Status</th><th></th></tr>${cur.list.map((x) => `<tr><td>${esc(x.title)}</td><td>${KIND[x.kind] || ''}</td><td>${rp(x.price)}</td><td>${x.stock}</td><td>${new Date(x.pickup_start).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}<br>s/d ${new Date(x.pickup_end).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${HALAL[x.halal_status] || '-'}</td>
        <td>${JSON.parse(x.allergens || '[]').map((a) => ALG[a] || a).join(', ') || '-'}</td><td><span class="pill ${x.active ? 'ok' : 'bad'}">${x.active ? 'Aktif' : 'Nonaktif'}</span>${x.disabled_reason ? `<div class="muted" style="font-size:13px;margin-top:4px;max-width:240px">Alasan: ${esc(x.disabled_reason)}</div>` : ''}${hidden(x) ? `<div class="muted" style="font-size:13px;margin-top:4px;max-width:240px">Tidak tampil ke pembeli: ${hidden(x)}</div>` : ''}</td>
        <td><button class="btn" data-act="${x.id}" data-to="${x.active ? 0 : 1}">${x.active ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>`).join('')}</table></div>`;
  },
};
function ordersTable(o) {
  return o.length ? `<div class="scroll"><table><tr><th>#</th><th>Waktu</th><th>Customer</th><th>Toko</th><th>Listing</th><th>Total</th><th>Status</th></tr>${o.map((x) => `<tr><td>${x.id}</td><td>${new Date(x.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(x.customer_name)}</td><td>${esc(x.shop_name)}</td><td>${esc(x.box_title)} &times;${x.qty}</td><td>${rp(x.total)}</td><td><span class="pill ${ST[x.status][1]}">${ST[x.status][0]}</span>${x.payment_status === 'forfeited' ? ' <span class="muted">dana hangus</span>' : ''}</td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada transaksi.</p>';
}
const TCAT = { verifikasi: 'Verifikasi toko', listing: 'Listing', pesanan: 'Pesanan / pickup', pembayaran: 'Pembayaran', teknis: 'Masalah teknis', komplain_merchant: 'Komplain terhadap merchant', komplain_customer: 'Komplain terhadap customer', lainnya: 'Lainnya' };
const when = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
async function thread(id) {
  const { ticket: t, messages } = await api('/support/tickets/' + id);
  return `<a class="back" href="#" id="back"><span class="bi" aria-hidden="true">&larr;</span>Semua percakapan</a><div class="top" style="margin:12px 0"><h2 style="font-size:26px">${esc(t.subject)}</h2><span class="pill ${t.status === 'resolved' ? 'ok' : ''}">${t.status === 'resolved' ? 'Selesai' : 'Terbuka'}</span></div>
    <p class="muted">${t.user_role === 'customer' ? 'Customer' : esc(t.shop_name || 'Merchant')} (${esc(t.user_name)}) &middot; ${TCAT[t.category] || ''}${t.order_ref ? ' &middot; ref: ' + esc(t.order_ref) : ''} &middot; dibuat ${when(t.created_at)}</p>
    <div class="chat" id="chat">${messages.map((m) => `<div class="msg ${m.sender_role === 'admin' ? 'me' : 'adm'}"><div class="who">${m.sender_role === 'admin' ? 'Admin (kamu)' : esc(t.user_name)} &middot; ${when(m.created_at)}</div>${esc(m.body)}</div>`).join('')}</div>
    <form id="rf" class="panel" style="margin-top:14px;max-width:760px" novalidate><label for="rb" style="margin-top:0">Balas</label><textarea id="rb" rows="3" class="auto" placeholder="Tulis balasan untuk merchant..."></textarea>
      <div class="err" id="re" role="alert"></div><div class="row" style="margin-top:10px"><button class="btn fill">Kirim balasan</button>${t.status === 'open' ? '<button type="button" class="btn" id="rs">Tandai selesai</button>' : ''}</div></form>`;
}
const BIND = {
  pelanggan: () => {
    const go = () => { VIEWS.cq = $('#cq').value.trim(); render('pelanggan'); };
    $('#cqb').onclick = go; $('#cq').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    document.querySelectorAll('[data-cd]').forEach((b) => (b.onclick = async () => {
      try {
        const d = await api('/admin/customers/' + b.dataset.cd); const ST2 = { paid: 'Siap diambil', picked_up: 'Sudah diambil', no_show: 'Hangus' };
        const ov = document.createElement('div'); ov.className = 'ovl';
        ov.innerHTML = `<div class="mdl" style="max-height:88vh;overflow:auto;width:min(680px,100%)"><h3>${esc(d.customer.name)}</h3><p class="muted" style="margin-top:0">${esc(d.customer.email)} &middot; bergabung ${new Date(d.customer.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}</p>
          <p><b>Strike pickup:</b> <span class="pill ${d.customer.strikes >= d.customer.strike_limit ? 'bad' : d.customer.strikes ? '' : 'ok'}">${d.customer.strikes} / ${d.customer.strike_limit}</span> <span class="muted">(pesanan dibayar yang tidak diambil; hanya dicatat)</span></p>
          <p><b>Toko favorit:</b> ${d.favorites.length ? d.favorites.map(esc).join(', ') : '-'}</p>
          ${d.orders.length ? `<div class="scroll"><table><tr><th>#</th><th>Waktu</th><th>Toko</th><th>Listing</th><th>Total</th><th>Status</th></tr>${d.orders.map((o) => `<tr><td>${o.id}</td><td>${new Date(o.created_at).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(o.shop_name)}</td><td>${esc(o.box_title)} &times;${o.qty}</td><td>${rp(o.total)}</td><td>${ST2[o.status] || o.status}</td></tr>`).join('')}</table></div>` : '<p class="empty">Belum ada pesanan.</p>'}
          <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn fill" id="cd-x">Tutup</button></div></div>`;
        document.body.appendChild(ov); const c = () => ov.remove(); ov.querySelector('#cd-x').onclick = c; ov.onclick = (e) => { if (e.target === ov) c(); };
      } catch (e) { toast(e.message); }
    }));
  },
  pesan: () => {
    document.querySelectorAll('[data-tf]').forEach((b) => (b.onclick = () => { VIEWS.tf = b.dataset.tf; render('pesan'); }));
    document.querySelectorAll('[data-t]').forEach((b) => { const open = () => { VIEWS.tid = b.dataset.t; render('pesan'); }; b.onclick = open; b.onkeydown = (e) => { if (e.key === 'Enter') open(); }; });
    if (!VIEWS.tid) return;
    const id = VIEWS.tid;
    $('#back').onclick = (e) => { e.preventDefault(); VIEWS.tid = null; render('pesan'); };
    const rb = $('#rb'); rb.addEventListener('input', () => { rb.style.height = 'auto'; rb.style.height = rb.scrollHeight + 'px'; });
    const c = $('#chat'); c.scrollTop = c.scrollHeight;
    $('#rf').onsubmit = async (e) => { e.preventDefault(); try { await api(`/support/tickets/${id}/messages`, { method: 'POST', body: { body: rb.value } }); render('pesan'); } catch (er) { $('#re').textContent = er.message; } };
    const rs = $('#rs'); if (rs) rs.onclick = async () => { await api(`/support/tickets/${id}/resolve`, { method: 'POST' }); toast('Percakapan ditandai selesai.'); render('pesan'); };
    window.__poll = setInterval(() => { if (view === 'pesan' && VIEWS.tid === id && !$('#rb').value) render('pesan'); }, 10000);
  },
  verifikasi: () => {
    bindVer();
    document.querySelectorAll('[data-vf]').forEach((b) => (b.onclick = () => { VIEWS.vf = b.dataset.vf; render('verifikasi'); }));
    document.querySelectorAll('[data-rev]').forEach((b) => (b.onclick = () => reviewDialog(b.dataset.rev, b.dataset.id, b.closest('.card').querySelector('b').textContent)));
  },
  merchant: bindVer,
  ulasan: () => document.querySelectorAll('[data-rvdel]').forEach((b) => (b.onclick = async () => { if (!confirm('Hapus ulasan ini?')) return; try { await api('/admin/reviews/' + b.dataset.rvdel, { method: 'DELETE' }); toast('Ulasan dihapus.'); render('ulasan'); } catch (e) { toast(e.message); } })),
  transaksi: () => document.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { VIEWS.f = b.dataset.f; render('transaksi'); })),
  listing: () => {
    document.querySelectorAll('[data-shop]').forEach((b) => (b.onclick = () => { VIEWS.lm = +b.dataset.shop; render('listing'); }));
    const lb = $('#lback'); if (lb) lb.onclick = (e) => { e.preventDefault(); VIEWS.lm = null; render('listing'); };
    document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
      const id = b.dataset.act;
      if (b.dataset.to === '1') { try { await api(`/admin/boxes/${id}/active`, { method: 'POST', body: { active: true } }); toast('Listing diaktifkan kembali.'); render('listing'); } catch (e) { toast(e.message); } return; }
      const title = b.closest('tr').children[0].textContent;
      const ov = document.createElement('div'); ov.className = 'ovl';
      ov.innerHTML = `<form class="mdl" novalidate role="dialog" aria-modal="true"><h3>Nonaktifkan listing</h3><p class="muted" style="margin-top:0"><b>${esc(title)}</b><br>Alasan ini dikirim ke merchant lewat Chat admin dan tampil di dashboard mereka.</p>
        <label for="rs-why">Alasan penonaktifan (wajib)</label><textarea id="rs-why" rows="4" class="auto" placeholder="Contoh: Deskripsi menyebut 'roti segar' padahal sisa kemarin. Mohon perbaiki deskripsi dan info alergen."></textarea>
        <div class="err" id="rs-err" role="alert"></div><div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" id="rs-c">Batal</button><button class="btn fill">Nonaktifkan</button></div></form>`;
      document.body.appendChild(ov); const ta = ov.querySelector('#rs-why'); ta.focus();
      ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
      const close = () => ov.remove(); ov.querySelector('#rs-c').onclick = close; ov.onclick = (e) => { if (e.target === ov) close(); };
      ov.querySelector('form').onsubmit = async (e) => {
        e.preventDefault();
        try { await api(`/admin/boxes/${id}/active`, { method: 'POST', body: { active: false, reason: ta.value } }); close(); toast('Listing dinonaktifkan dan alasan dikirim ke merchant.'); render('listing'); }
        catch (er) { ov.querySelector('#rs-err').textContent = er.message; }
      };
    }));
  },
};
function reviewDialog(decision, id, shop) {
  const need = decision === 'need_docs', revoke = decision === 'revoke';
  const ov = document.createElement('div'); ov.className = 'ovl';
  ov.innerHTML = `<form class="mdl" novalidate role="dialog" aria-modal="true"><h3>${need ? 'Minta dokumen tambahan' : revoke ? 'Cabut verifikasi toko' : 'Tidak menyetujui toko'}</h3><p class="muted" style="margin-top:0"><b>${esc(shop)}</b><br>${need ? 'Pilih dokumen yang dibutuhkan. Merchant mendapat pesan di Chat admin dan bisa mengunggahnya di Profil toko.' : revoke ? 'Toko tidak tampil ke pembeli sampai diverifikasi lagi. Alasan dikirim ke merchant lewat Chat admin dan tampil di dashboard-nya.' : 'Alasan dikirim ke merchant lewat Chat admin. Merchant bisa memperbaiki data lalu mengirim ulang.'}</p>
    ${need ? `<fieldset class="fs" style="margin:0 0 10px"><legend>Dokumen yang dibutuhkan</legend>${(VIEWS.docOpts || []).map((d) => `<label class="chk"><input type="checkbox" name="dn" value="${esc(d)}"> ${esc(d)}</label>`).join('')}<label for="dx" style="margin-top:8px">Dokumen lain (opsional)</label><input id="dx" placeholder="Tulis nama dokumen lain"></fieldset>` : ''}
    <label for="rn">${need ? 'Catatan untuk merchant (wajib)' : revoke ? 'Alasan pencabutan verifikasi (wajib)' : 'Alasan tidak disetujui (wajib)'}</label><textarea id="rn" rows="3" class="auto" placeholder="${need ? 'Contoh: Foto NIB buram, mohon unggah ulang yang jelas.' : 'Contoh: Alamat dan foto toko tidak sesuai dengan lokasi di Google Maps.'}"></textarea>
    <div class="err" id="rn-err" role="alert"></div><div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" id="rn-c">Batal</button><button class="btn fill">${need ? 'Kirim permintaan' : revoke ? 'Cabut verifikasi' : 'Tolak pengajuan'}</button></div></form>`;
  document.body.appendChild(ov); const ta = ov.querySelector('#rn'); ta.focus();
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
  const close = () => ov.remove(); ov.querySelector('#rn-c').onclick = close; ov.onclick = (e) => { if (e.target === ov) close(); };
  ov.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    const docs = need ? [...ov.querySelectorAll('input[name=dn]:checked')].map((c) => c.value).concat(ov.querySelector('#dx').value.trim() ? [ov.querySelector('#dx').value.trim()] : []) : [];
    try { await (revoke ? api(`/admin/merchants/${id}/verify`, { method: 'POST', body: { verified: false, reason: ta.value } }) : api(`/admin/merchants/${id}/review`, { method: 'POST', body: { decision, note: ta.value, docs } })); close(); toast(revoke ? 'Verifikasi dicabut dan alasan dikirim ke merchant.' : need ? 'Permintaan dokumen dikirim ke merchant.' : 'Pengajuan ditolak dan alasan dikirim ke merchant.'); render(view); }
    catch (er) { ov.querySelector('#rn-err').textContent = er.message; }
  };
}
function bindVer() {
  document.querySelectorAll('[data-ver]').forEach((b) => (b.onclick = async () => {
    if (b.dataset.ok !== '1') return reviewDialog('revoke', b.dataset.ver, b.closest('.card').querySelector('b').textContent);
    try { await api(`/admin/merchants/${b.dataset.ver}/review`, { method: 'POST', body: { decision: 'approve' } }); toast('Merchant disetujui.'); render(view); } catch (e) { toast(e.message); }
  }));
}
token ? start() : showLogin();
