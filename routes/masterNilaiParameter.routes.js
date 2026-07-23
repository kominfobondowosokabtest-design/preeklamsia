const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/masterNilaiParameter.controller');

// Endpoint: /api/master-nilai-parameter
module.exports = crudRoutes(controller);
