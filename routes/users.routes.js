const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/users.controller');

// Endpoint: /api/users
module.exports = crudRoutes(controller);
