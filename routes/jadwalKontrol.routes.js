const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/jadwalKontrol.controller');

// Endpoint: /api/jadwal-kontrol
module.exports = crudRoutes(controller);
