const Router = require('./lib/router');

const router = new Router();
router.get('/api/health', () => ({ status: 'ok', time: new Date().toISOString() }));
require('./routes/auth')(router);
require('./routes/merchant')(router);
require('./routes/boxes')(router);
require('./routes/orders')(router);
require('./routes/admin')(router);
require('./routes/support')(router);
require('./routes/favorites')(router);
require('./routes/reviews')(router);
require('./routes/impact')(router);
require('./routes/notifications')(router);

module.exports = router;
