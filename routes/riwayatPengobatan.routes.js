const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/riwayatPengobatan.controller');

// Endpoint: /api/riwayat-pengobatan
module.exports = crudRoutes(controller);
