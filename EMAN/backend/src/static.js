// Menyajikan website (folder /public) dari server yang sama dengan API
const fs = require('node:fs');
const path = require('node:path');

const config = require('./config');
const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json' };

function serveStatic(req, res) {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Foto yang diupload merchant disimpan di luar /public
  if (pathname.startsWith('/uploads/')) {
    const f = path.join(config.uploadDir, path.basename(pathname));
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=3600' });
    return fs.createReadStream(f).pipe(res);
  }
  let file = path.join(ROOT, pathname === '/' ? 'index.html' : pathname === '/admin' || pathname === '/admin/' ? 'admin.html' : pathname);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }   // cegah akses di luar /public
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}
module.exports = serveStatic;
