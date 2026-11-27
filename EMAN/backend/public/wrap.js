/* Semua kolom ketik satu baris (teks, pencarian, telepon, url) otomatis menjadi kotak yang turun ke baris bawah
   saat teks sudah mentok, bukan menggulir ke kanan. Berjalan sebelum HTML dipasang, jadi kode lain tidak perlu diubah. */
(() => {
  const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  const OK = /^(text|search|tel|url)$/i;
  const conv = (html) => html.replace(/<input\b([^>]*?)\/?>/gi, (m, a) => {
    const t = (a.match(/\btype\s*=\s*"([^"]*)"/i) || a.match(/\btype\s*=\s*'([^']*)'/i) || [, 'text'])[1];
    if (!OK.test(t)) return m;
    let val = '';
    a = a.replace(/\bvalue\s*=\s*"([^"]*)"/i, (_, v) => ((val = v), '')).replace(/\btype\s*=\s*("[^"]*"|'[^']*')/i, '');
    a = /\bclass\s*=\s*"/i.test(a) ? a.replace(/\bclass\s*=\s*"/i, 'class="wrapin ') : a + ' class="wrapin"';
    return `<textarea rows="1"${a}>${val}</textarea>`;
  });
  Object.defineProperty(Element.prototype, 'innerHTML', { ...d, set(v) { d.set.call(this, typeof v === 'string' ? conv(v) : v); } });

  const fit = (el) => {
    if (!el.scrollHeight) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + (el.offsetHeight - el.clientHeight) + 'px';
  };
  const fitAll = (root) => (root.querySelectorAll ? root.querySelectorAll('textarea.wrapin') : []).forEach(fit);
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.classList || !t.classList.contains('wrapin')) return;
    if (/[\r\n]/.test(t.value)) t.value = t.value.replace(/[\r\n]+/g, ' ');
    fit(t);
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key !== 'Enter' || !t.classList || !t.classList.contains('wrapin')) return;
    e.preventDefault();               // satu baris logis: Enter mengirim form, bukan membuat baris baru
    if (t.form && t.form.requestSubmit) t.form.requestSubmit();
  });
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && (n.matches('textarea.wrapin') ? fit(n) : fitAll(n))))).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', () => fitAll(document));
  window.addEventListener('load', () => fitAll(document));
})();
