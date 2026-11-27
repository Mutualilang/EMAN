// Router mini: cukup untuk kebutuhan Eman tanpa library tambahan
const { HttpError, readJson, sendJson } = require('./http');
const config = require('../config');

class Router {
  constructor() {
    this.routes = [];
  }

  add(method, path, ...handlers) {
    const keys = [];
    const re = new RegExp('^' + path.replace(/:([a-zA-Z]+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '/?$');
    this.routes.push({ method, re, keys, handlers });
  }
  get(p, ...h) { this.add('GET', p, ...h); }
  post(p, ...h) { this.add('POST', p, ...h); }
  put(p, ...h) { this.add('PUT', p, ...h); }
  delete(p, ...h) { this.add('DELETE', p, ...h); }

  // Handler menerima "ctx" ({ params, query, body, user, status }) dan mengembalikan data JSON.
  async handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'OPTIONS') return sendJson(res, 204, {}, config.corsOrigin);
      for (const r of this.routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        const ctx = {
          req,
          params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])),
          query: Object.fromEntries(url.searchParams),
          body: ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readJson(req) : {},
          user: null,
          status: 200,
        };
        let out;
        for (const h of r.handlers) {
          const v = await h(ctx);
          if (v !== undefined) out = v;
        }
        if (typeof out === 'string') {
          res.writeHead(ctx.status, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end(out);
        }
        return sendJson(res, ctx.status, out ?? { ok: true }, config.corsOrigin);
      }
      throw new HttpError(404, 'Endpoint tidak ditemukan.');
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message }, config.corsOrigin);
      console.error(err);
      return sendJson(res, 500, { error: 'Terjadi kesalahan di server.' }, config.corsOrigin);
    }
  }
}

module.exports = Router;
