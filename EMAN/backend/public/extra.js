/* Eman: keranjang, pembayaran (Xendit), notifikasi, ulasan, dampak, lokasi.
   Dimuat sebelum app.js; hanya mendefinisikan fungsi (dipakai oleh app.js saat halaman dirender). */
const L = (id, en) => (window.__lang === 'en' ? en : id);
const stars = (n) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const ratingLine = (avg, cnt) => (cnt ? `<span class="rate" title="${avg}/5">★ ${Number(avg).toFixed(1)} <span class="muted">(${cnt})</span></span>` : '');
function openModal(html, { onClose } = {}) {
  const m = document.querySelector('#modal'); m.hidden = false;
  m.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><button class="x" aria-label="${L('Tutup', 'Close')}" id="mx">&times;</button>${html}</div>`;
  const close = () => { m.hidden = true; m.innerHTML = ''; m.onclick = null; if (onClose) onClose(); };
  document.querySelector('#mx').onclick = close; m.onclick = (e) => { if (e.target === m) close(); };
  return close;
}
const cfm = (title, text, yes, no) => new Promise((res) => {
  let done = false; const fin = (v) => { if (!done) { done = true; res(v); } };
  const close = openModal(`<h2>${title}</h2><p class="muted">${text}</p><div class="row" style="margin-top:14px"><button class="btn fill" id="cy">${yes}</button><button class="btn" id="cn">${no}</button></div>`, { onClose: () => fin(false) });
  document.querySelector('#cy').onclick = () => { fin(true); close(); }; document.querySelector('#cn').onclick = () => { close(); };
});

// ================= KERANJANG =================
// Keranjang disimpan per akun customer (kunci berisi id akun), jadi tidak tercampur antar akun dan tidak ada keranjang untuk tamu.
const cartKey = () => (S.user && S.user.role === 'customer' ? 'eman_cart_' + S.user.id : null);
try { localStorage.removeItem('eman_cart'); } catch {} // keranjang lama yang dipakai bersama
const MAXQ = 2;
const cartGet = () => { const k = cartKey(); if (!k) return []; try { const c = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(c) ? c : []; } catch { return []; } };
const cartSet = (c) => { const k = cartKey(); if (k) { try { localStorage.setItem(k, JSON.stringify(c)); } catch {} } cartBadge(); };
const cartCount = () => cartGet().reduce((s, x) => s + x.qty, 0);
function cartBadge() { const e = document.querySelector('#cart-n'); if (e) { const n = cartCount(); e.textContent = n; e.hidden = !n; } }
async function cartAdd(box, qty) {
  let c = cartGet();
  if (c.length && c[0].m !== box.merchant_id) {
    const ok = await cfm(L('Keranjang berisi toko lain', 'Your cart has another shop'), L('Satu pembayaran hanya untuk satu toko. Kosongkan keranjang lama dan tambahkan listing ini?', 'One payment covers one shop only. Empty the old cart and add this listing?'), L('Ya, ganti keranjang', 'Yes, replace cart'), L('Batal', 'Cancel'));
    if (!ok) return false; c = [];
  }
  const ex = c.find((x) => x.id === box.id);
  if (ex) ex.qty = Math.min(MAXQ, ex.qty + qty); else c.push({ id: box.id, qty: Math.min(MAXQ, qty), m: box.merchant_id });
  cartSet(c); return true;
}

async function pageCart() {
  if (!S.user) { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Masuk untuk melihat keranjangmu', 'Log in to see your cart')}</h2><p>${L('Keranjang tersimpan di akunmu.', 'Your cart is saved to your account.')}</p><button class="btn fill" id="l">${L('Masuk', 'Log in')}</button></div></div>`; $('#l').onclick = () => authModal('login', () => route()); return; }
  if (S.user && S.user.role === 'merchant') { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Keranjang', 'Cart')}</h2><p>${L('Akun merchant hanya untuk berjualan.', 'Merchant accounts are for selling only.')}</p></div></div>`; return; }
  loading();
  let items = cartGet();
  const st = pageCart.st || (pageCart.st = { pay: 'qris', code: '' });
  const rows = [];
  for (const it of items) { try { rows.push({ it, box: (await api('/boxes/' + it.id)).box }); } catch { rows.push({ it, box: null }); } }
  // buang yang sudah tidak ada
  const gone = rows.filter((r) => !r.box); if (gone.length) { cartSet(cartGet().filter((x) => !gone.some((g) => g.it.id === x.id))); }
  const live = rows.filter((r) => r.box);
  const buyable = (r) => r.box.status === 'available';
  let disc = 0, vmsg = '';
  const subtotal = () => live.filter(buyable).reduce((s, r) => s + r.box.price * Math.min(r.it.qty, r.box.stock, MAXQ), 0);
  const draw = () => {
    if (!live.length) { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Keranjangmu kosong', 'Your cart is empty')}</h2><p>${L('Tambahkan Surprise Bag atau produk dari satu toko, lalu bayar sekaligus.', 'Add Surprise Bags or products from one shop and pay once.')}</p><a class="btn fill" href="#/discover">${L('Cari penawaran', 'Browse offers')}</a></div></div>`; return; }
    const sub = subtotal(); const d = Math.min(disc, sub);
    app.innerHTML = `<div class="wrap"><section><h2>${L('Keranjang', 'Cart')}</h2><p class="muted" style="margin-top:0">${L('Dari', 'From')} <b>${esc(live[0].box.shop_name)}</b>. ${L('Satu pembayaran = satu toko = satu QR untuk semua pesanan.', 'One payment = one shop = one QR for the whole order.')}</p>
      <div class="two" style="margin-top:14px"><div style="display:flex;flex-direction:column;gap:10px">
      ${live.map((r) => { const b = r.box; const max = Math.max(1, Math.min(MAXQ, b.stock)); return `<div class="panel cartrow"><div style="flex:1;min-width:0"><b>${esc(b.title)}</b><div class="muted">${KIND[b.kind]} &middot; ${L('Pickup', 'Pickup')} ${hm(b.pickup_start)}&ndash;${hm(b.pickup_end)}</div>
          ${buyable(r) ? '' : `<div class="notice" style="margin-top:6px">${L({ ended: 'Pickup sudah berakhir', sold_out: 'Stok habis', verifying: 'Toko sedang ditinjau admin' }[b.status] || 'Tidak tersedia', { ended: 'Pickup has ended', sold_out: 'Sold out', verifying: 'Shop under review' }[b.status] || 'Unavailable')}. ${L('Hapus dari keranjang untuk lanjut.', 'Remove it to continue.')}</div>`}</div>
          <div style="text-align:right"><div class="price">${rp(b.price * r.it.qty)}</div>
          <select data-q="${b.id}" aria-label="${L('Jumlah', 'Quantity')}" ${buyable(r) ? '' : 'disabled'}>${Array.from({ length: max }, (_, i) => i + 1).map((n) => `<option ${n === Math.min(r.it.qty, max) ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <button class="btn" data-rm="${b.id}" style="margin-left:6px">${L('Hapus', 'Remove')}</button></div></div>`; }).join('')}
      </div>
      <aside class="panel" style="position:sticky;top:84px">
        <label>${L('Cara menerima pesanan', 'How to receive')}</label>
        <div class="fulfil"><label class="fo on"><input type="radio" checked><span><b>${L('Ambil di toko (pickup)', 'Pick up at the shop')}</b><small>${L('Tunjukkan QR atau kode 6 digit.', 'Show the QR or 6-digit code.')}</small></span></label>
        <label class="fo off"><input type="radio" disabled><span><b>${L('Dikirim ke alamatmu', 'Delivery to your address')}</b><small>${L('Segera hadir. Saat ini Eman hanya melayani pickup.', 'Coming soon. Eman currently offers pickup only.')}</small></span></label></div>
        <label for="pay">${L('Pembayaran', 'Payment')}</label><select id="pay">${[['qris', L('QRIS (GoPay, OVO, DANA, BCA, dan lainnya)', 'QRIS (GoPay, OVO, DANA, BCA, and more)')], ['transfer', L('Transfer bank', 'Bank transfer')], ['card', L('Kartu debit / kredit', 'Debit / credit card')]].map((p) => `<option value="${p[0]}" ${st.pay === p[0] ? 'selected' : ''}>${p[1]}</option>`).join('')}</select>
        <label for="vc">${L('Kode voucher', 'Voucher code')}</label><div class="row" style="flex-wrap:nowrap"><input id="vc" placeholder="${L('Contoh: EMAN5', 'Example: EMAN5')}" value="${esc(st.code)}"><button class="btn" id="vcb" type="button">${L('Pakai', 'Apply')}</button></div>
        <div id="vmsg" class="muted" role="status">${esc(vmsg)}</div>
        <div style="margin-top:14px"><div class="sum"><span>Subtotal</span><span>${rp(sub)}</span></div>${d ? `<div class="sum"><span>Voucher</span><span>-${rp(d)}</span></div>` : ''}<div class="sum t"><span>Total</span><span>${rp(sub - d)}</span></div></div>
        <p class="muted">${L('Bayar penuh sekarang. Pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan; jika tidak diambil sampai jendela pickup tutup, dana hangus.', 'Pay in full now. Paid orders cannot be cancelled or refunded; if not collected before the pickup window closes the money is forfeited.')}</p>
        <button class="btn fill big" id="co" style="width:100%" ${live.every(buyable) ? '' : 'disabled'}>${S.user ? L('Bayar sekarang', 'Pay now') : L('Masuk untuk membayar', 'Log in to pay')}</button>
        <div class="err" id="coe" role="alert"></div>
      </aside></div></section></div>`;
    app.querySelectorAll('[data-q]').forEach((s) => (s.onchange = () => { const c = cartGet(); const x = c.find((y) => y.id === +s.dataset.q); if (x) x.qty = +s.value; cartSet(c); live.find((r) => r.box.id === +s.dataset.q).it.qty = +s.value; recheck(); }));
    app.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { cartSet(cartGet().filter((x) => x.id !== +b.dataset.rm)); pageCart(); }));
    $('#pay').onchange = (e) => (st.pay = e.target.value);
    $('#vcb').onclick = () => { st.code = $('#vc').value.trim(); recheck(true); };
    $('#co').onclick = checkout;
  };
  const recheck = async (show) => {
    if (!st.code) { disc = 0; vmsg = ''; return draw(); }
    try { const r = await api('/vouchers/check', { method: 'POST', body: { code: st.code, subtotal: subtotal() } }); disc = r.discount; vmsg = show ? L(`Voucher ${r.code} dipakai: potongan ${rp(r.discount)}.`, `Voucher ${r.code} applied: ${rp(r.discount)} off.`) : ''; }
    catch (e) { disc = 0; vmsg = e.message; }
    draw();
  };
  const checkout = async () => {
    if (!S.user) return authModal('login', () => pageCart());
    if (S.user.role !== 'customer') return;
    const b = $('#co'); b.disabled = true;
    try {
      const g = await api('/checkout', { method: 'POST', body: { items: live.filter(buyable).map((r) => ({ box_id: r.box.id, qty: Math.min(r.it.qty, MAXQ) })), pay_method: st.pay, voucher_code: st.code || undefined } });
      cartSet([]); st.code = ''; go('/pay/' + g.group_id);
    } catch (e) { b.disabled = false; $('#coe').textContent = e.message; }
  };
  if (st.code) await recheck(false); else draw();
}

// ================= PEMBAYARAN =================
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
async function pagePay(gid) {
  if (!S.user) { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Masuk dulu', 'Log in first')}</h2><button class="btn fill" id="l">${L('Masuk', 'Log in')}</button></div></div>`; $('#l').onclick = () => authModal('login', route); return; }
  loading();
  const cfg = await api('/payments/config');
  let v = await api('/payments/' + encodeURIComponent(gid));
  const draw = () => {
    const p = v.payment, first = v.orders[0];
    const list = `<div class="panel" style="background:var(--cream);margin:10px 0">${v.orders.map((o) => `<div class="sum"><span>${esc(o.box_title)} &times; ${o.qty}</span><span>${rp(o.subtotal)}</span></div>`).join('')}${v.discount ? `<div class="sum"><span>Voucher</span><span>-${rp(v.discount)}</span></div>` : ''}<div class="sum t"><span>Total</span><span>${rp(v.total)}</span></div></div>`;
    let body;
    if (p.status === 'pending') {
      body = `<div class="notice"><b>${L('Menunggu pembayaran', 'Awaiting payment')}</b> &middot; ${L('Sisa waktu', 'Time left')} <b id="cd">--:--</b><br>${L('Stok ditahan untukmu sampai waktu habis. Setelah itu pesanan otomatis kedaluwarsa.', 'Your items are held until the timer ends, then the order expires automatically.')}</div>
        ${list}
        ${p.provider === 'xendit' ? `<a class="btn fill big" id="open" style="width:100%;text-align:center;margin-top:10px" href="${esc(p.invoice_url)}" target="_blank" rel="noopener">${L('Bayar sekarang', 'Pay now')}</a>
        <p class="muted">${L('Halaman pembayaran Xendit terbuka di tab baru. Setelah membayar, status di sini berubah menjadi LUNAS otomatis.', 'The Xendit payment page opens in a new tab. After you pay, the status here turns PAID automatically.')}</p>`
        : `<div class="notice" style="margin-top:10px"><b>${L('Mode uji (simulasi)', 'Test mode (simulation)')}</b> &mdash; ${L('Xendit belum dikonfigurasi di server, jadi tidak ada uang sungguhan.', 'Xendit is not configured on the server, so no real money is involved.')}</div>
        <button class="btn fill big" id="sim" style="width:100%;margin-top:8px">${L('Simulasikan pembayaran berhasil', 'Simulate successful payment')}</button>`}
        <div class="row" style="margin-top:10px"><button class="btn" id="chk">${L('Cek status pembayaran', 'Check payment status')}</button><button class="btn" id="cnl">${L('Batalkan tagihan', 'Cancel this payment')}</button></div><div class="err" id="pe" role="alert"></div>`;
    } else if (p.status === 'paid') {
      const ref = 'EMN-' + String(gid).replace(/^G/, '').slice(0, 8).toUpperCase();
      const mlabel = { qris: 'QRIS', transfer: L('Transfer bank', 'Bank transfer'), card: L('Kartu debit / kredit', 'Debit / credit card') }[p.pay_method] || p.pay_method;
      const via = p.provider === 'sim' ? L('Simulasi (mode uji)', 'Simulation (test mode)') : p.provider === 'free' ? L('Gratis (voucher)', 'Free (voucher)') : (p.paid_method ? String(p.paid_method).replace(/_/g, ' ') : 'Xendit');
      const when2 = p.paid_at ? new Date(p.paid_at).toLocaleString(LOC(), { dateStyle: 'long', timeStyle: 'short' }).replace(/:/g, '.') : '-';
      const row = (k, val) => `<div class="rc-r"><span>${k}</span><b>${val}</b></div>`;
      const vcode = (first.voucher_code || '');
      body = `<div class="receipt" id="receipt">
        <div class="rc-head"><div class="rc-ok" aria-hidden="true">&#10003;</div><h2>${L('Pembayaran berhasil', 'Payment successful')}</h2><span class="pill ok">LUNAS</span>
          <div class="rc-amt">${rp(v.total)}</div><div class="muted">${when2}</div></div>
        <div class="rc-sec"><h4>${L('Detail pembayaran', 'Payment details')}</h4>
          ${row(L('No. pesanan', 'Order no.'), `<span id="rcref">${ref}</span>`)}${row(L('Metode', 'Method'), esc(mlabel))}${row(L('Dibayar via', 'Paid via'), esc(via))}${row(L('Status', 'Status'), L('LUNAS', 'PAID'))}</div>
        <div class="rc-sec"><h4>${L('Pembeli', 'Customer')}</h4>${row(L('Nama', 'Name'), esc(first.customer_name))}${row('Email', esc(S.user.email))}</div>
        <div class="rc-sec"><h4>${L('Toko dan pickup', 'Shop and pickup')}</h4>
          ${row(L('Toko', 'Shop'), esc(first.shop_name))}${row(L('Alamat', 'Address'), esc(first.shop_address || '-'))}${row(L('Jendela pickup', 'Pickup window'), `${dt(first.pickup_start)} &ndash; ${hm(first.pickup_end)}`)}${first.status === 'paid' ? row(L('Kode pickup', 'Pickup code'), `<span class="mono">${esc(first.pickup_code)}</span>`) : ''}</div>
        <div class="rc-sec"><h4>${L('Rincian pesanan', 'Order items')}</h4>
          ${v.orders.map((o) => `<div class="rc-i"><div><b>${esc(o.box_title)}</b><div class="muted">${KIND[o.box_kind] || ''} &middot; ${o.qty} &times; ${rp(Math.round(o.subtotal / o.qty))}</div></div><b>${rp(o.subtotal)}</b></div>`).join('')}
          <div class="rc-r" style="margin-top:8px"><span>Subtotal</span><b>${rp(v.subtotal)}</b></div>
          ${v.discount ? `<div class="rc-r"><span>Voucher${vcode ? ' (' + esc(vcode) + ')' : ''}</span><b>-${rp(v.discount)}</b></div>` : ''}
          <div class="rc-r tot"><span>Total</span><b>${rp(v.total)}</b></div></div>
        <p class="muted" style="font-size:13px;margin:10px 0 0">${L('Pesanan yang sudah dibayar tidak dapat dibatalkan atau dikembalikan. Jika tidak diambil sampai jendela pickup tutup, dana hangus. Simpan bukti ini sebagai referensi.', 'Paid orders cannot be cancelled or refunded. If not collected before the pickup window closes, the money is forfeited. Keep this receipt for reference.')}</p></div>
        <a class="btn fill big noprint" style="width:100%;text-align:center;margin-top:12px" href="#/orders/${esc(gid)}">${L('Lihat QR pickup', 'View pickup QR')}</a>
        <div class="row noprint" style="margin-top:8px"><button class="btn" id="rc-print" type="button">${L('Cetak / simpan PDF', 'Print / save as PDF')}</button><button class="btn" id="rc-copy" type="button">${L('Salin no. pesanan', 'Copy order no.')}</button></div>`;
    } else if (p.status === 'paid_late') {
      body = `<div class="notice bad"><b>${L('Pembayaran masuk terlambat', 'Late payment received')}</b><br>${L('Tagihan sudah kedaluwarsa dan pesanan tidak dapat dipulihkan. Tim Eman akan menangani pengembalian dana secara manual. Hubungi admin bila perlu.', 'The payment had already expired and the order could not be restored. The Eman team will handle a manual refund. Contact support if needed.')}</div>${list}`;
    } else {
      body = `<div class="notice bad"><b>${p.status === 'cancelled' ? L('Tagihan dibatalkan', 'Payment cancelled') : L('Tagihan kedaluwarsa', 'Payment expired')}</b><br>${L('Belum ada uang yang dipotong dan stok sudah dikembalikan.', 'Nothing was charged and the stock was released.')}</div>${list}<a class="btn fill" style="margin-top:10px" href="#/discover">${L('Cari penawaran lagi', 'Browse offers again')}</a>`;
    }
    app.innerHTML = `<div class="wrap" style="max-width:600px"><section><a class="back" href="#/orders"><span class="bi" aria-hidden="true">&larr;</span>${L('Pesanan saya', 'My orders')}</a>
      <div class="panel" style="margin-top:12px"><h2 style="font-size:24px">${L('Pembayaran', 'Payment')}</h2><p class="muted" style="margin-top:0">${esc(first.shop_name)}</p>${body}</div></section></div>`;
    const pr = $('#rc-print'); if (pr) pr.onclick = () => window.print();
    const cp = $('#rc-copy'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText($('#rcref').textContent); toast(L('Nomor pesanan disalin.', 'Order number copied.')); } catch { toast($('#rcref').textContent); } };
    const tick = () => { const e = $('#cd'); if (e) e.textContent = mmss(new Date(p.expires_at) - Date.now()); };
    tick(); clearInterval(window.__poll);
    if (p.status === 'pending') {
      window.__poll = setInterval(async () => {
        tick();
        if (new Date(p.expires_at) - Date.now() < -3000 || (Date.now() % 5000) < 1000) { try { const nv = await api('/payments/' + encodeURIComponent(gid)); if (nv.payment.status !== 'pending') { v = nv; if (nv.payment.status === 'paid') toast(L('Pembayaran diterima. Pesananmu LUNAS.', 'Payment received. Your order is PAID.')); draw(); } } catch {} }
      }, 1000);
      $('#chk').onclick = async () => { try { v = await api(`/payments/${encodeURIComponent(gid)}/check`, { method: 'POST' }); if (v.payment.status === 'pending') toast(L('Belum ada pembayaran masuk.', 'No payment received yet.')); draw(); } catch (e) { $('#pe').textContent = e.message; } };
      $('#cnl').onclick = async () => { if (!(await cfm(L('Batalkan tagihan?', 'Cancel this payment?'), L('Pesanan belum dibayar akan dibatalkan dan stok dikembalikan.', 'The unpaid order will be cancelled and the stock released.'), L('Ya, batalkan', 'Yes, cancel'), L('Kembali', 'Back')))) return;
        try { v = await api(`/payments/${encodeURIComponent(gid)}/cancel`, { method: 'POST' }); draw(); } catch (e) { $('#pe').textContent = e.message; } };
      const sim = $('#sim'); if (sim) sim.onclick = async () => { try { v = await api(`/payments/${encodeURIComponent(gid)}/simulate`, { method: 'POST' }); toast(L('Pembayaran (simulasi) berhasil.', 'Payment (simulated) succeeded.')); draw(); } catch (e) { $('#pe').textContent = e.message; } };
    }
  };
  draw();
}

// ================= PESANAN =================
const STATUS = {
  pending: [L('Menunggu pembayaran', 'Awaiting payment'), 'wait'], paid: [L('Siap diambil', 'Ready for pickup'), ''], picked_up: [L('Selesai', 'Completed'), 'ok'],
  no_show: ['No-show', 'bad'], expired: [L('Kedaluwarsa', 'Expired'), 'bad'],
};
const FUND = { pending: L('Belum dibayar', 'Unpaid'), paid: L('Sudah dibayar', 'Paid'), forfeited: L('Dana hangus', 'Forfeited'), expired: L('Tidak dibayar', 'Not paid') };

function groupOrders(orders) {
  const m = new Map();
  for (const o of orders) { if (!m.has(o.group_id)) m.set(o.group_id, []); m.get(o.group_id).push(o); }
  return [...m.values()].map((g) => ({ gid: g[0].group_id, list: g, status: g[0].status, shop: g[0].shop_name, total: g.reduce((s, o) => s + o.total, 0), pay: g[0].payment_status, lead: g[0] }));
}
async function pageOrders() {
  if (!S.user) { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Masuk untuk melihat pesananmu', 'Log in to see your orders')}</h2><p>${L('Kamu masih bisa menjelajah tanpa akun.', 'You can still browse without an account.')}</p><button class="btn fill" id="l">${L('Masuk', 'Log in')}</button></div></div>`; $('#l').onclick = () => authModal('login', route); return; }
  loading();
  const { orders } = await api('/orders');
  const gs = groupOrders(orders);
  const row = (g) => `<a class="card" href="#/${g.status === 'pending' ? 'pay' : 'orders'}/${g.gid}"><div class="row" style="justify-content:space-between"><b>${esc(g.shop)}</b><span class="pill ${STATUS[g.status][1]}">${STATUS[g.status][0]}</span></div>
    <span class="muted">${g.list.map((o) => `${esc(o.box_title)} &times; ${o.qty}`).join(', ')} &middot; ${rp(g.total)} &middot; ${FUND[g.pay] || ''}</span>${g.status === 'pending' ? `<span class="muted">${L('Ketuk untuk membayar', 'Tap to pay')}</span>` : ''}</a>`;
  const act = gs.filter((g) => g.status === 'paid' || g.status === 'pending'), done = gs.filter((g) => !['paid', 'pending'].includes(g.status));
  app.innerHTML = `<div class="wrap"><section><h2>${L('Pesanan saya', 'My orders')}</h2>
    <h3 style="margin:18px 0 10px">${L('Aktif', 'Active')}</h3><div class="grid">${act.map(row).join('') || `<p class="muted">${L('Tidak ada pesanan aktif.', 'No active orders.')} <a href="#/discover">${L('Cari penawaran', 'Browse offers')}</a></p>`}</div>
    <h3 style="margin:24px 0 10px">${L('Riwayat', 'History')}</h3><div class="grid">${done.map(row).join('') || `<p class="muted">${L('Belum ada riwayat.', 'No history yet.')}</p>`}</div></section></div>`;
}

async function pageOrder(id) {
  if (!S.user) return pageOrders();
  loading();
  const { order: o0, group, review } = await api('/orders/' + encodeURIComponent(id));
  if (o0.status === 'pending') return go('/pay/' + o0.group_id);
  const os = group.orders, o = os[0], gid = o.group_id;
  const left = Math.round((new Date(o.pickup_end) - Date.now()) / 60000);
  const items = os.map((x) => `${esc(x.box_title)} &times; ${x.qty}`).join('<br>');
  let body;
  if (o.status === 'paid') {
    body = `<h3 style="text-align:center">${L('Tunjukkan QR ke kasir', 'Show this QR to the cashier')}</h3><div class="qr" id="qr"></div>
      <p class="muted" style="text-align:center">${L('Jika QR gagal dipindai, sebutkan kode cadangan ini:', 'If the QR fails, give this backup code:')}</p><div class="code">${esc(o.pickup_code)}</div>
      <p class="muted" style="text-align:center">${L('Jendela pickup', 'Pickup window')} ${hm(o.pickup_start)}&ndash;${hm(o.pickup_end)} &middot; ${L('tutup dalam', 'closes in')} ${Math.max(left, 0)} ${L('menit', 'min')}</p>
      <div class="row" style="justify-content:center"><button class="btn" id="late">${L('Saya terlambat', "I'm running late")}</button></div>
      <p class="muted" style="text-align:center">${o.late_notice ? L('Merchant sudah diberi tahu. ', 'The merchant has been notified. ') : ''}${L('Jika tidak diambil sampai jendela tutup, dana tidak dikembalikan (hangus).', 'If not collected before the window closes, the money is forfeited.')}</p>`;
  } else if (o.status === 'picked_up') {
    body = `<h3>${L('Pickup berhasil, selamat menikmati.', 'Pickup done, enjoy!')}</h3><p>${L('Pembayaran', 'Payment of')} ${rp(group.total)} ${L('sudah lunas. Terima kasih sudah ikut mengurangi food waste.', 'is settled. Thanks for helping reduce food waste.')}</p>
      <div class="panel" style="background:var(--cream)"><h3 style="margin-top:0">${review ? L('Ulasanmu', 'Your review') : L('Beri ulasan untuk toko ini', 'Rate this shop')}</h3>
      <div class="starpick" id="sp" role="radiogroup" aria-label="${L('Bintang', 'Stars')}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-s="${n}" class="${review && review.rating >= n ? 'on' : ''}" aria-label="${n}">★</button>`).join('')}</div>
      <label for="rvc">${L('Komentar (opsional)', 'Comment (optional)')}</label><textarea id="rvc" maxlength="500" rows="3">${esc(review ? review.comment : '')}</textarea>
      <div class="err" id="rve" role="alert"></div><button class="btn fill" id="rvs" style="margin-top:8px">${review ? L('Perbarui ulasan', 'Update review') : L('Kirim ulasan', 'Submit review')}</button></div>
      <a class="btn" href="#/impact" style="margin-top:10px">${L('Lihat dampakmu', 'See your impact')}</a>`;
  } else if (o.status === 'no_show') {
    body = `<h3>${L('Jendela pickup sudah tutup.', 'The pickup window has closed.')}</h3><p>${L('Pesanan tidak diambil, jadi dana', 'The order was not collected, so')} ${rp(group.total)} ${L('hangus dan tidak dikembalikan. Kamu bisa memesan lagi kapan saja.', 'is forfeited and not refunded. You can order again anytime.')}</p><a class="btn" href="#/discover">${L('Cari penawaran lain', 'Browse other offers')}</a>`;
  } else {
    body = `<h3>${L('Pesanan kedaluwarsa', 'Order expired')}</h3><p>${L('Pembayaran tidak diselesaikan tepat waktu, jadi pesanan dibatalkan dan tidak ada dana yang terpotong.', 'Payment was not completed in time, so the order was cancelled and nothing was charged.')}</p><a class="btn" href="#/discover">${L('Cari penawaran', 'Browse offers')}</a>`;
  }
  app.innerHTML = `<div class="wrap" style="max-width:560px"><section><a class="back" href="#/orders"><span class="bi" aria-hidden="true">&larr;</span>${L('Pesanan saya', 'My orders')}</a>
    <div class="panel" style="margin-top:12px"><div class="row" style="justify-content:space-between"><h2 style="font-size:24px">${esc(o.shop_name)}</h2><span class="pill ${STATUS[o.status][1]}">${STATUS[o.status][0]}</span></div>
    <p class="muted">${items}<br>${rp(group.total)} &middot; ${FUND[o.payment_status] || ''}<br>${L('Lokasi', 'Location')}: ${esc(o.shop_address)}<br><a href="#/pay/${esc(gid)}">${L('Lihat bukti pembayaran', 'View payment receipt')}</a></p>${body}</div></section></div>`;
  if (o.status === 'paid') {
    try { const q = qrcode(0, 'M'); q.addData(o.qr_token); q.make(); $('#qr').innerHTML = q.createSvgTag(4); }
    catch { $('#qr').innerHTML = `<code style="word-break:break-all">${esc(o.qr_token)}</code>`; }
    $('#late').onclick = async () => { try { const r = await api(`/orders/${encodeURIComponent(gid)}/late`, { method: 'POST' }); toast(r.message); pageOrder(id); } catch (e) { toast(e.message); } };
  }
  if (o.status === 'picked_up') {
    let rating = review ? review.rating : 0;
    const paint = () => app.querySelectorAll('#sp [data-s]').forEach((b) => b.classList.toggle('on', +b.dataset.s <= rating));
    app.querySelectorAll('#sp [data-s]').forEach((b) => (b.onclick = () => { rating = +b.dataset.s; paint(); }));
    $('#rvs').onclick = async () => {
      if (!rating) { $('#rve').textContent = L('Pilih jumlah bintang dulu.', 'Pick a star rating first.'); return; }
      try { await api(`/orders/${encodeURIComponent(gid)}/review`, { method: 'POST', body: { rating, comment: $('#rvc').value } }); toast(L('Terima kasih atas ulasanmu!', 'Thanks for your review!')); pageOrder(id); } catch (e) { $('#rve').textContent = e.message; }
    };
  }
}

// ================= ULASAN =================
function reviewList(d) {
  if (!d.count) return `<p class="muted">${L('Belum ada ulasan.', 'No reviews yet.')}</p>`;
  const mx = Math.max(...Object.values(d.distribution));
  return `<div class="rvsum"><div class="big">${d.average.toFixed(1)}</div><div><div class="stars">${stars(d.average)}</div><div class="muted">${d.count} ${L('ulasan', 'reviews')}</div></div>
    <div class="dist">${[5, 4, 3, 2, 1].map((n) => `<div><span>${n}★</span><i style="width:${mx ? (d.distribution[n] / mx) * 100 : 0}%"></i><em>${d.distribution[n]}</em></div>`).join('')}</div></div>
    ${d.reviews.map((r) => `<div class="rv"><div class="row" style="justify-content:space-between"><b>${esc(r.name)}</b><span class="stars">${stars(r.rating)}</span></div>${r.comment ? `<p style="margin:4px 0">${esc(r.comment)}</p>` : ''}<span class="muted">${new Date(r.created_at).toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>`).join('')}`;
}
async function merchantReviewsTab() { return `<h3>${L('Ulasan pembeli', 'Customer reviews')}</h3><p class="muted" style="margin-top:0">${L('Ulasan dari pembeli setelah pesanan diambil.', 'Reviews left by customers after pickup.')}</p>${reviewList(await api('/merchant/reviews'))}`; }

// ================= DAMPAK =================
const nfmt = (n, d = 0) => Number(n).toLocaleString(LOC(), { maximumFractionDigits: d });
async function pageImpact() {
  if (!S.user || S.user.role !== 'customer') { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Dampakmu', 'Your impact')}</h2><p>${L('Masuk sebagai customer untuk melihat berapa makanan yang kamu selamatkan dan berapa kamu hemat.', 'Log in as a customer to see how much food you saved and how much you spent less.')}</p><button class="btn fill" id="l">${L('Masuk', 'Log in')}</button></div></div>`; const b = $('#l'); b.onclick = () => authModal('login', route); return; }
  loading();
  const d = await api('/impact');
  const tile = (v, l, cls = '') => `<div class="stile ${cls}"><b>${v}</b><span>${l}</span></div>`;
  const mx = Math.max(1, ...d.months.map((m) => m.portions));
  app.innerHTML = `<div class="wrap"><section style="max-width:860px"><h2>${L('Dampakmu', 'Your impact')}</h2>
    <p class="muted" style="margin-top:0">${d.portions ? L('Ringkasan dari pesanan yang sudah kamu ambil. Terima kasih sudah ikut mengurangi food waste!', 'A summary of orders you have picked up. Thanks for helping reduce food waste!') : L('Belum ada pesanan yang diambil. Setelah pickup pertamamu selesai, dampakmu muncul di sini.', 'No picked-up orders yet. After your first pickup, your impact shows up here.')}</p>
    <div class="sgrid">${tile(nfmt(d.portions), L('Porsi makanan terselamatkan', 'Food portions rescued'), 'ok')}${tile(rp(d.savings), L('Total penghematan', 'Total savings'), 'ok')}${tile('≈ ' + nfmt(d.weight_kg, 1) + ' kg', L('Estimasi makanan terselamatkan', 'Estimated food rescued'))}${tile('≈ ' + nfmt(d.co2e_kg, 1) + ' kg', L('Estimasi emisi CO₂e dihindari', 'Estimated CO₂e avoided'))}${tile(d.pickups, L('Pickup selesai', 'Pickups completed'))}${tile(d.shops, L('Toko berbeda', 'Different shops'))}</div>
    ${d.waiting_portions ? `<div class="notice" style="margin-top:14px">${L(`${d.waiting_portions} porsi lagi menunggu diambil. Dampaknya dihitung setelah pickup selesai.`, `${d.waiting_portions} more portions are waiting for pickup. They count once picked up.`)}</div>` : ''}
    ${d.months.length ? `<h3 style="margin-top:26px">${L('Per bulan', 'By month')}</h3><div class="mbars">${d.months.map((m) => `<div><span>${m.month}</span><i style="width:${(m.portions / mx) * 100}%"></i><em>${m.portions} ${L('porsi', 'portions')} &middot; ${rp(m.savings)}</em></div>`).join('')}</div>` : ''}
    <p class="muted" style="margin-top:22px;font-size:13px">${L('Cara menghitung', 'How this is calculated')}: ${L('penghematan = harga normal listing dikurangi yang kamu bayar. Berat dan CO₂e adalah estimasi kasar: 1 porsi ≈', 'savings = the listing\'s normal price minus what you paid. Weight and CO₂e are rough estimates: 1 portion ≈')} ${d.assumptions.kg_per_portion} kg, 1 kg ${L('makanan terbuang ≈', 'of wasted food ≈')} ${d.assumptions.co2e_per_kg} kg CO₂e. ${L('Untuk Surprise Bag, harga normal adalah estimasi dari toko.', 'For Surprise Bags the normal price is the shop\'s estimate.')}</p>
    <a class="btn fill" href="#/discover" style="margin-top:8px">${L('Selamatkan makanan lagi', 'Rescue more food')}</a></section></div>`;
}
async function impactStrip() {
  try { const d = await api('/impact'); if (!d.portions) return '';
    return `<a class="impstrip" href="#/impact"><b>${L('Dampakmu', 'Your impact')}</b><span>${nfmt(d.portions)} ${L('porsi diselamatkan', 'portions rescued')}</span><span>${L('hemat', 'saved')} ${rp(d.savings)}</span><span>≈ ${nfmt(d.co2e_kg, 1)} kg CO₂e</span><u>${L('Lihat', 'View')} &rarr;</u></a>`; } catch { return ''; }
}
async function communityImpact() {
  try { const d = await api('/impact/community'); if (!d.portions) return '';
    return `<div class="sgrid" style="margin:22px 0">${[[nfmt(d.portions), L('porsi makanan diselamatkan bersama Eman', 'food portions rescued with Eman')], ['≈ ' + nfmt(d.weight_kg, 0) + ' kg', L('estimasi makanan tidak terbuang', 'estimated food kept from waste')], [rp(d.savings), L('total penghematan pembeli', 'total shopper savings')], [d.shops, L('toko terverifikasi', 'verified shops')]].map((x) => `<div class="stile"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>`; } catch { return ''; }
}

// ================= NOTIFIKASI =================
function notifText(n) {
  const p = n.params || {};
  switch (n.kind) {
    case 'payment_paid': return L(`Pembayaran ${rp(p.amount || 0)} diterima. Pesananmu LUNAS, QR pickup siap.`, `Payment of ${rp(p.amount || 0)} received. Your order is PAID and the pickup QR is ready.`);
    case 'payment_expired': return L('Tagihan kedaluwarsa. Pesanan dibatalkan dan stok dikembalikan.', 'Payment expired. The order was cancelled and stock released.');
    case 'pickup_soon': return L(`Pickup di ${p.shop} dimulai pukul ${hm(p.start)}. Tutup pukul ${hm(p.end)}.`, `Pickup at ${p.shop} opens at ${hm(p.start)} and closes at ${hm(p.end)}.`);
    case 'pickup_open': return L(`Jendela pickup di ${p.shop} sudah buka (sampai ${hm(p.end)}). Tunjukkan QR-mu.`, `Your pickup window at ${p.shop} is open (until ${hm(p.end)}). Show your QR.`);
    case 'pickup_closing': return L(`Pickup di ${p.shop} tutup pukul ${hm(p.end)}, kurang dari 1 jam lagi. Jika tidak diambil, dana hangus.`, `Pickup at ${p.shop} closes at ${hm(p.end)}, in under an hour. If not collected the money is forfeited.`);
    case 'review_request': return L(`Bagaimana pengalamanmu di ${p.shop}? Beri ulasan.`, `How was ${p.shop}? Leave a review.`);
    default: return n.kind;
  }
}
async function notifPoll(first) {
  if (!S.user || S.user.role !== 'customer') return;
  try {
    const d = await api('/notifications'); S.unread = d.unread;
    const seen = Number(localStorage.getItem('eman_nseen') || 0);
    const fresh = d.notifications.filter((n) => !n.read_at && n.id > seen);
    if (d.notifications.length) { try { localStorage.setItem('eman_nseen', String(Math.max(seen, ...d.notifications.map((n) => n.id)))); } catch {} }
    if (!first && fresh.length) {
      toast(notifText(fresh[0]));
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Eman', { body: notifText(fresh[0]) }); } catch {}
    }
    const e = document.querySelector('#bell-n'); if (e) { e.textContent = d.unread; e.hidden = !d.unread; }
  } catch {}
}
function startNotifPoll() { if (startNotifPoll.t) return; startNotifPoll.t = setInterval(() => notifPoll(false), 60000); notifPoll(true); }
function stopNotifPoll() { clearInterval(startNotifPoll.t); startNotifPoll.t = null; S.unread = 0; }
async function pageNotifications() {
  if (!S.user || S.user.role !== 'customer') { app.innerHTML = `<div class="wrap"><div class="empty"><h2>${L('Notifikasi', 'Notifications')}</h2><p>${L('Masuk sebagai customer untuk melihat notifikasi.', 'Log in as a customer to see notifications.')}</p></div></div>`; return; }
  loading();
  const d = await api('/notifications');
  const can = 'Notification' in window;
  app.innerHTML = `<div class="wrap"><section style="max-width:720px"><div class="row" style="justify-content:space-between"><h2>${L('Notifikasi', 'Notifications')}</h2>${d.unread ? `<button class="btn" id="mr">${L('Tandai semua dibaca', 'Mark all read')}</button>` : ''}</div>
    <div class="panel" style="margin:12px 0"><label class="chk" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="rp" ${S.user.remind_pickup ? 'checked' : ''}> <b>${L('Pengingat jadwal pickup', 'Pickup reminders')}</b></label>
      <p class="muted" style="margin:6px 0 0">${L('Kamu diingatkan 30 menit sebelum pickup dibuka, saat dibuka, dan 1 jam sebelum tutup.', "You're reminded 30 min before pickup opens, when it opens, and 1 hour before it closes.")}</p>
      ${can && Notification.permission === 'default' ? `<button class="btn" id="bn" style="margin-top:8px">${L('Aktifkan notifikasi browser', 'Enable browser notifications')}</button>` : ''}
      ${can && Notification.permission === 'denied' ? `<p class="muted" style="margin:6px 0 0">${L('Notifikasi browser diblokir di pengaturan browser.', 'Browser notifications are blocked in your browser settings.')}</p>` : ''}</div>
    ${d.notifications.length ? d.notifications.map((n) => `<a class="card nt ${n.read_at ? '' : 'unread'}" href="${esc(n.link || '#/orders')}"><span>${esc(notifText(n))}</span><span class="muted">${when(n.created_at)}</span></a>`).join('') : `<div class="empty"><p>${L('Belum ada notifikasi.', 'No notifications yet.')}</p></div>`}</section></div>`;
  const mr = $('#mr'); if (mr) mr.onclick = async () => { await api('/notifications/read', { method: 'POST', body: {} }); S.unread = 0; renderNav(); pageNotifications(); };
  $('#rp').onchange = async (e) => { try { await api('/auth/profile', { method: 'PUT', body: { remind_pickup: e.target.checked } }); S.user.remind_pickup = e.target.checked ? 1 : 0; toast(e.target.checked ? L('Pengingat diaktifkan.', 'Reminders on.') : L('Pengingat dimatikan.', 'Reminders off.')); } catch (er) { toast(er.message); } };
  const bn = $('#bn'); if (bn) bn.onclick = async () => { await Notification.requestPermission(); pageNotifications(); };
  // membuka halaman = dianggap dibaca
  if (d.unread) { api('/notifications/read', { method: 'POST', body: {} }).then(() => { S.unread = 0; const e = document.querySelector('#bell-n'); if (e) e.hidden = true; }).catch(() => {}); }
}

// ================= LOKASI =================
const LOC_KEY = 'eman_loc';
function getLoc() {
  if (S.user && S.user.role === 'customer') return S.user.location || null;
  try { return JSON.parse(localStorage.getItem(LOC_KEY) || 'null'); } catch { return null; }
}
async function saveLoc(loc) {
  if (S.user && S.user.role === 'customer') { const r = await api('/auth/location', { method: 'PUT', body: loc }); S.user.location = r.location; return r.location; }
  try { localStorage.setItem(LOC_KEY, JSON.stringify(loc)); } catch {} return loc;
}
async function clearLoc() {
  if (S.user && S.user.role === 'customer') { await api('/auth/location', { method: 'PUT', body: { clear: true } }); S.user.location = null; }
  try { localStorage.removeItem(LOC_KEY); } catch {}
}
async function syncGuestLoc() { // lokasi yang dipilih saat belum login ikut tersimpan ke akun
  if (S.user && S.user.role === 'customer' && !S.user.location) {
    let g = null; try { g = JSON.parse(localStorage.getItem(LOC_KEY) || 'null'); } catch {}
    if (g) { try { await saveLoc(g); } catch {} }
  }
}
const NOM = 'https://nominatim.openstreetmap.org';
const cityOf = (a = {}) => a.city || a.town || a.municipality || a.city_district || a.county || a.regency || a.state_district || a.suburb || a.village || '';
async function geocode(q) {
  const r = await fetch(`${NOM}/search?format=jsonv2&limit=5&countrycodes=id&addressdetails=1&accept-language=${window.__lang === 'en' ? 'en' : 'id'}&q=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error('geocode');
  return (await r.json()).map((x) => ({ label: x.display_name, lat: +x.lat, lng: +x.lon, city: cityOf(x.address) }));
}
async function reverseGeo(lat, lng) {
  const r = await fetch(`${NOM}/reverse?format=jsonv2&addressdetails=1&accept-language=${window.__lang === 'en' ? 'en' : 'id'}&lat=${lat}&lon=${lng}`);
  if (!r.ok) throw new Error('geocode');
  const x = await r.json(); return { label: x.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng, city: cityOf(x.address) };
}
const myPosition = () => new Promise((ok, no) => { if (!navigator.geolocation) return no(new Error('nogeo')); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), no, { timeout: 10000, maximumAge: 60000 }); });

// Dialog atur lokasi. opts.title/onDone/skippable
function locationDialog(opts = {}) {
  const cur = getLoc(); let picked = cur && cur.lat != null ? { label: cur.label, lat: cur.lat, lng: cur.lng, city: cur.city } : null; let results = [];
  const close = openModal(`<h2>${opts.title || L('Atur lokasimu', 'Set your location')}</h2>
    <p class="muted" style="margin-top:0">${L('Dengan lokasi, Eman menampilkan makanan terdekat lebih dulu. Kamu juga bisa mencari lokasi lain, mis. kota tempat kamu akan berada. Pengiriman ke alamat segera hadir; saat ini pesanan diambil di toko.', 'With a location, Eman shows the nearest food first. You can also search another place. Delivery is coming soon; for now orders are picked up at the shop.')}</p>
    <button class="btn" id="lg" type="button" style="width:100%">${L('Gunakan lokasi saya saat ini', 'Use my current location')}</button>
    <label for="la">${L('Atau cari alamat / daerah', 'Or search an address / area')}</label>
    <div class="row" style="flex-wrap:nowrap"><input id="la" placeholder="${L('Contoh: BSD City, Tangerang Selatan', 'Example: BSD City, South Tangerang')}" value="${esc(cur ? cur.address || cur.label || '' : '')}"><button class="btn" id="ls" type="button">${L('Cari', 'Search')}</button></div>
    <div id="lr" class="locres" role="listbox"></div>
    <label for="lc">${L('Kota / kecamatan', 'City / district')}</label><input id="lc" value="${esc(cur ? cur.city || '' : '')}" placeholder="${L('Contoh: Tangerang Selatan', 'Example: South Tangerang')}">
    <div id="lsel" class="muted" role="status" style="margin-top:6px"></div><div class="err" id="le" role="alert"></div>
    <div class="row" style="margin-top:12px"><button class="btn fill" id="lok" type="button">${L('Simpan lokasi', 'Save location')}</button>${opts.skippable ? `<button class="btn" id="lskip" type="button">${L('Lewati dulu', 'Skip for now')}</button>` : ''}${cur ? `<button class="btn" id="lclr" type="button">${L('Hapus lokasi', 'Remove location')}</button>` : ''}</div>`);
  const sel = () => { $('#lsel').textContent = picked ? `${L('Dipilih', 'Selected')}: ${picked.label}` : ''; };
  sel();
  const showRes = () => { $('#lr').innerHTML = results.map((r, i) => `<button type="button" class="lr" data-i="${i}">${esc(r.label)}</button>`).join(''); $('#lr').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { picked = results[+b.dataset.i]; if (picked.city) $('#lc').value = picked.city; $('#la').value = picked.label; $('#lr').innerHTML = ''; sel(); })); };
  $('#ls').onclick = async () => {
    const q = $('#la').value.trim(); if (q.length < 3) { $('#le').textContent = L('Ketik minimal 3 huruf.', 'Type at least 3 characters.'); return; }
    $('#le').textContent = ''; $('#ls').disabled = true;
    try { results = await geocode(q); if (!results.length) $('#le').textContent = L('Alamat tidak ditemukan di peta. Kamu tetap bisa menyimpan dengan mengisi kota/kecamatan.', 'Address not found on the map. You can still save by filling in the city/district.'); showRes(); }
    catch { $('#le').textContent = L('Pencarian peta sedang tidak bisa dipakai. Isi kota/kecamatan lalu simpan.', 'Map search is unavailable right now. Fill in the city/district and save.'); }
    $('#ls').disabled = false;
  };
  $('#la').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ls').click(); } };
  $('#lg').onclick = async () => {
    $('#le').textContent = ''; $('#lg').disabled = true;
    try { const p = await myPosition(); try { picked = await reverseGeo(p.lat, p.lng); } catch { picked = { label: L('Lokasi saat ini', 'Current location'), lat: p.lat, lng: p.lng, city: '' }; } if (picked.city) $('#lc').value = picked.city; sel(); }
    catch { $('#le').textContent = L('Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser, atau cari alamat secara manual.', 'Could not read your location. Allow location access in the browser, or search an address manually.'); }
    $('#lg').disabled = false;
  };
  $('#lok').onclick = async () => {
    const city = $('#lc').value.trim(), text = $('#la').value.trim();
    if (!picked && !city && !text) { $('#le').textContent = L('Pilih lokasi, cari alamat, atau isi kota/kecamatan.', 'Pick a location, search an address, or fill in the city/district.'); return; }
    const loc = picked ? { label: picked.label, address: text || picked.label, city: city || picked.city || '', lat: picked.lat, lng: picked.lng } : { label: text || city, address: text, city };
    try { await saveLoc(loc); close(); toast(L('Lokasi disimpan.', 'Location saved.')); if (opts.onDone) opts.onDone(); else route(); } catch (e) { $('#le').textContent = e.message; }
  };
  const sk = $('#lskip'); if (sk) sk.onclick = () => close();
  const cl = $('#lclr'); if (cl) cl.onclick = async () => { await clearLoc(); close(); toast(L('Lokasi dihapus.', 'Location removed.')); route(); };
}

// Tombol "Gunakan lokasi" untuk merchant: simpan titik toko (tanpa verifikasi ulang)
function merchantLocationPanel(m) {
  const has = m.lat != null && m.lng != null;
  return `<div class="panel" style="max-width:760px;margin-top:14px"><h3>${L('Titik lokasi toko di peta', 'Shop map location')}</h3>
    <p class="muted" style="margin-top:0">${L('Dipakai agar pembeli di sekitar tokomu menemukan listing lebih dulu (pencarian terdekat). Tidak memicu verifikasi ulang.', 'Used so nearby shoppers find your listings first (nearby search). Does not trigger re-verification.')}</p>
    <p id="ml-st">${has ? `${L('Tersimpan', 'Saved')}: ${Number(m.lat).toFixed(5)}, ${Number(m.lng).toFixed(5)}` : L('Belum diatur.', 'Not set yet.')}</p>
    <div class="row"><button class="btn" id="ml-here" type="button">${L('Gunakan lokasi saya sekarang', 'Use my current location')}</button><button class="btn" id="ml-addr" type="button">${L('Cari dari alamat toko', 'Find from shop address')}</button>${has ? `<button class="btn" id="ml-clr" type="button">${L('Hapus titik', 'Remove point')}</button>` : ''}</div><div class="err" id="ml-e" role="alert"></div></div>`;
}
function bindMerchantLocation(m) {
  const set = async (lat, lng) => { try { await api('/merchant/location', { method: 'PUT', body: { lat, lng } }); await loadMe(); toast(L('Titik lokasi toko disimpan.', 'Shop location saved.')); pageMerchant(); } catch (e) { $('#ml-e').textContent = e.message; } };
  const h = $('#ml-here'); if (!h) return;
  h.onclick = async () => { $('#ml-e').textContent = ''; try { const p = await myPosition(); set(p.lat, p.lng); } catch { $('#ml-e').textContent = L('Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser.', 'Could not read your location. Allow location access in the browser.'); } };
  $('#ml-addr').onclick = async () => {
    $('#ml-e').textContent = '';
    try { const q = [m.address, m.city].filter(Boolean).join(', '); const r = await geocode(q); if (!r.length) throw new Error('none'); set(r[0].lat, r[0].lng); }
    catch { $('#ml-e').textContent = L('Alamat tidak ditemukan di peta. Coba tombol lokasi saat ini dari tempat tokomu.', 'Address not found on the map. Try the current-location button from the shop.'); }
  };
  const c = $('#ml-clr'); if (c) c.onclick = async () => { await api('/merchant/location', { method: 'PUT', body: { clear: true } }); await loadMe(); pageMerchant(); };
}
