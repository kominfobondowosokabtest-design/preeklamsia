const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/masterParameterResiko.controller');

// Endpoint: /api/master-parameter-resiko
module.exports = crudRoutes(controller);
