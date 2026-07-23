const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/roles.controller');

// Endpoint: /api/roles
module.exports = crudRoutes(controller);
