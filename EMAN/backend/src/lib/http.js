class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const bad = (msg) => new HttpError(400, msg);
const unauthorized = (msg = 'Silakan masuk dulu.') => new HttpError(401, msg);
const forbidden = (msg = 'Kamu tidak punya akses.') => new HttpError(403, msg);
const notFound = (msg = 'Data tidak ditemukan.') => new HttpError(404, msg);
const conflict = (msg) => new HttpError(409, msg);

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 4_000_000) throw bad('Data terlalu besar.');
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw bad('Format JSON tidak valid.');
  }
}

function sendJson(res, status, data, corsOrigin) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  });
  res.end(body);
}

// Validasi sederhana
const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const str = (v, name, { min = 1, max = 200 } = {}) => {
  if (typeof v !== 'string' || v.trim().length < min) throw bad(`${name} wajib diisi.`);
  if (v.trim().length > max) throw bad(`${name} terlalu panjang.`);
  return v.trim();
};
const int = (v, name, { min = 0, max = 100_000_000 } = {}) => {
  if (!Number.isInteger(v) || v < min || v > max) throw bad(`${name} harus bilangan bulat ${min}-${max}.`);
  return v;
};

module.exports = { HttpError, bad, unauthorized, forbidden, notFound, conflict, readJson, sendJson, isEmail, str, int };
