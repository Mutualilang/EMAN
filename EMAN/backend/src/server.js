const http = require('node:http');
const config = require('./config');
const router = require('./app');
const serveStatic = require('./static');
const { sweepNoShows } = require('./lib/orders');
const { sweepPayments } = require('./lib/payments');
const { scanPickupReminders, scanReviewRequests } = require('./lib/notify');

const server = http.createServer((req, res) => {
  const isApi = req.url.startsWith('/api');
  if (!isApi && (req.method === 'GET' || req.method === 'HEAD')) return serveStatic(req, res);
  return router.handle(req, res);
});

// Tandai no-show otomatis tiap menit
sweepNoShows();
setInterval(sweepNoShows, 60_000).unref();
const tick = () => { sweepPayments().catch((e) => console.error('[sweep]', e.message)); try { scanPickupReminders(); scanReviewRequests(); } catch (e) { console.error('[notif]', e.message); } };
tick();
setInterval(tick, 60_000).unref();

if (require.main === module) {
  server.listen(config.port, () => console.log(`Eman backend jalan di http://localhost:${config.port}`));
}
module.exports = server;
