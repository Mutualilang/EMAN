// Dipakai oleh "npm run dev": jalankan server (auto-restart saat file berubah)
// lalu buka Chrome satu kali.
const { spawn, exec } = require('node:child_process');
const path = require('node:path');
const crypto = require('node:crypto');
const config = require('./config');

const url = `http://localhost:${config.port}`;
const server = spawn(process.execPath, ['--watch', path.join(__dirname, 'server.js')], {
  stdio: 'inherit',
  // Kunci login baru tiap "npm run dev" dijalankan: semua akun otomatis keluar saat server dimatikan lalu dinyalakan lagi.
  // (Restart otomatis karena file diedit tetap memakai kunci yang sama, jadi login tidak hilang saat ngoding.)
  env: { ...process.env, JWT_SECRET: crypto.randomBytes(32).toString('hex') },
});

function openBrowser() {
  if (process.env.NO_OPEN) return;
  const fallback = () => {
    const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
    exec(cmd, () => {});
  };
  if (process.platform === 'win32') exec(`start "" chrome "${url}"`, (err) => err && fallback());
  else if (process.platform === 'darwin') exec(`open -a "Google Chrome" "${url}"`, (err) => err && fallback());
  else exec(`google-chrome "${url}"`, (err) => err && fallback());
}
setTimeout(openBrowser, 1500);

const stop = () => { server.kill(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.on('exit', (code) => process.exit(code ?? 0));
