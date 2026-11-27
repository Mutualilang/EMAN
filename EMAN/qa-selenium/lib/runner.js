// Kerangka tes sederhana + pembuat laporan HTML/JSON. Setiap tes = satu "test case" QA.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

class Skip extends Error {}
const tests = [];
// meta: { id, title, steps:[...], expected }
const test = (meta, fn) => tests.push({ ...meta, fn });
const skip = (why) => { throw new Skip(why); };

async function runAll(ctx, outDir) {
  const results = [];
  const started = new Date();
  for (const t of tests) {
    const t0 = Date.now(); let status = 'PASS', actual = t.expected, shot = null;
    process.stdout.write(`\n[${t.id}] ${t.title}\n`);
    try {
      const out = await t.fn(ctx);
      if (typeof out === 'string') actual = out; // tes boleh menjelaskan hasil aktual
    } catch (e) {
      if (e instanceof Skip) { status = 'SKIP'; actual = e.message; }
      else { status = 'FAIL'; actual = String(e && e.message ? e.message : e).split('\n')[0]; }
    }
    try { shot = await ctx.h.shot(`${t.id}_${status}`); } catch { /* browser mungkin sudah mati */ }
    const ms = Date.now() - t0;
    console.log(`   -> ${status} (${(ms / 1000).toFixed(1)} dtk)${status === 'PASS' ? '' : ' : ' + actual}`);
    results.push({ id: t.id, title: t.title, steps: t.steps, expected: t.expected, actual, status, ms, shot });
  }
  const summary = { total: results.length, pass: results.filter((r) => r.status === 'PASS').length, fail: results.filter((r) => r.status === 'FAIL').length, skip: results.filter((r) => r.status === 'SKIP').length };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ started, finished: new Date(), baseUrl: ctx.baseUrl, summary, results }, null, 2));
  fs.writeFileSync(path.join(outDir, 'report.html'), html({ started, baseUrl: ctx.baseUrl, summary, results }));
  return { summary, results };
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function html({ started, baseUrl, summary, results }) {
  const rate = summary.total - summary.skip ? Math.round((summary.pass / (summary.total - summary.skip)) * 100) : 0;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan QA Eman (Selenium)</title><style>
body{font:15px/1.5 system-ui,Segoe UI,sans-serif;margin:32px;color:#1d2b24;background:#f7f4ec}h1{margin:0 0 4px}
.sum{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.sum div{background:#fff;border-radius:12px;padding:12px 18px;min-width:110px}.sum b{display:block;font-size:26px}
table{border-collapse:collapse;width:100%;background:#fff;border-radius:12px;overflow:hidden}th,td{border-bottom:1px solid #e6e0d0;padding:10px;vertical-align:top;text-align:left}th{background:#e9e4d3}
.PASS{color:#1b6b3a;font-weight:700}.FAIL{color:#b3261e;font-weight:700}.SKIP{color:#8a6d00;font-weight:700}ol{margin:0;padding-left:18px}img{max-width:220px;border:1px solid #ddd;border-radius:6px}
</style></head><body><h1>Laporan Pengujian Otomatis Eman</h1><div>Alat: Selenium WebDriver (JavaScript) &middot; Target: ${esc(baseUrl)} &middot; Waktu: ${esc(started.toLocaleString('id-ID'))}</div>
<div class="sum"><div><b>${summary.total}</b>Total test case</div><div><b class="PASS">${summary.pass}</b>Lulus</div><div><b class="FAIL">${summary.fail}</b>Gagal</div><div><b class="SKIP">${summary.skip}</b>Dilewati</div><div><b>${rate}%</b>Tingkat lulus</div></div>
<table><tr><th>ID</th><th>Test case</th><th>Langkah</th><th>Hasil diharapkan</th><th>Hasil aktual</th><th>Status</th><th>Bukti</th></tr>
${results.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.title)}</td><td><ol>${(r.steps || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol></td><td>${esc(r.expected)}</td><td>${esc(r.actual)}</td><td class="${r.status}">${r.status}<br><small>${(r.ms / 1000).toFixed(1)} dtk</small></td><td>${r.shot ? `<a href="screenshots/${esc(r.shot)}"><img src="screenshots/${esc(r.shot)}" alt="${esc(r.id)}"></a>` : '-'}</td></tr>`).join('')}
</table></body></html>`;
}
module.exports = { test, skip, assert, runAll, Skip };
