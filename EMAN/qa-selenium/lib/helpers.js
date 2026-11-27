// Fungsi bantu supaya tes mudah dibaca: tunggu elemen, klik, ketik, ambil teks.
const fs = require('node:fs');
const path = require('node:path');
const { By, until } = require('selenium-webdriver');
const cfg = require('../config');

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function makeHelpers(driver, shotDir) {
  const h = {};
  // Tunggu sampai elemen ada di halaman DAN terlihat, lalu kembalikan elemennya
  h.find = async (css, timeout = cfg.TIMEOUT) => driver.wait(async () => {
    // Cari ulang tiap putaran: halaman Eman sering menggambar ulang elemen, sehingga elemen lama bisa "basi" (stale)
    try { const el = await driver.findElement(By.css(css)); return (await el.isDisplayed()) ? el : false; } catch { return false; }
  }, timeout, `Elemen tidak ditemukan / tidak terlihat: ${css}`);
  h.exists = async (css) => (await driver.findElements(By.css(css))).length > 0;
  h.count = async (css) => (await driver.findElements(By.css(css))).length;
  h.click = async (css) => {
    for (let i = 0; i < 3; i++) {
      const el = await h.find(css);
      try {
        await driver.executeScript('arguments[0].scrollIntoView({block:"center"})', el);
        try { await el.click(); } catch (e) { if (/stale/i.test(String(e.name || e))) throw e; await driver.executeScript('arguments[0].click()', el); } // cadangan jika tertutup toast/overlay
        if (cfg.SLOW_MS) await pause(cfg.SLOW_MS);
        return el;
      } catch (e) { if (i === 2 || !/stale/i.test(String(e.name || e.message || e))) throw e; await pause(200); }
    }
  };
  h.type = async (css, text) => {
    for (let i = 0; i < 3; i++) {
      const el = await h.find(css);
      try { await el.clear(); await el.sendKeys(text); if (cfg.SLOW_MS) await pause(cfg.SLOW_MS); return el; }
      catch (e) { if (i === 2 || !/stale/i.test(String(e.name || e.message || e))) throw e; await pause(200); }
    }
  };
  h.text = async (css) => (await (await h.find(css)).getText()).replace(/\s+/g, ' ').trim();
  // Tunggu sampai teks elemen mengandung kata tertentu
  h.waitText = async (css, sub, timeout = cfg.TIMEOUT) => {
    let last = '';
    await driver.wait(async () => {
      try { last = (await (await driver.findElement(By.css(css))).getText()).replace(/\s+/g, ' '); } catch { return false; }
      return last.toLowerCase().includes(String(sub).toLowerCase());
    }, timeout, `Teks "${sub}" tidak muncul di ${css}`);
    return last;
  };
  h.waitUrl = (part, timeout = cfg.TIMEOUT) => driver.wait(async () => (await driver.getCurrentUrl()).includes(part), timeout, `URL tidak memuat "${part}"`);
  h.goto = async (hash) => { await driver.get(cfg.BASE_URL + hash); await pause(250); };
  h.shot = async (name) => {
    fs.mkdirSync(shotDir, { recursive: true });
    const file = path.join(shotDir, name.replace(/[^\w.-]+/g, '_') + '.png');
    fs.writeFileSync(file, await driver.takeScreenshot(), 'base64');
    return path.basename(file);
  };
  // Panggil API Eman langsung (untuk menyiapkan data / membaca konfigurasi)
  h.api = async (p) => (await fetch(cfg.BASE_URL + '/api' + p)).json();
  return h;
}
module.exports = { makeHelpers, pause };
