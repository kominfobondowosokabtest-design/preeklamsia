const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/notifikasi.controller');

// Endpoint: /api/notifikasi
module.exports = crudRoutes(controller);
