const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/detailSkriningParameter.controller');

// Endpoint: /api/detail-skrining-parameter
module.exports = crudRoutes(controller);
