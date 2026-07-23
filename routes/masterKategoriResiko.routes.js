const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/masterKategoriResiko.controller');

// Endpoint: /api/master-kategori-resiko
module.exports = crudRoutes(controller);
