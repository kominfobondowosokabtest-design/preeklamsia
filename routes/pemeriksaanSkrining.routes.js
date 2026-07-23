const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/pemeriksaanSkrining.controller');

// Endpoint: /api/pemeriksaan-skrining
module.exports = crudRoutes(controller);
