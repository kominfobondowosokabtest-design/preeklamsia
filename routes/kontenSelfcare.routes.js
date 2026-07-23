const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/kontenSelfcare.controller');

// Endpoint: /api/konten-selfcare
module.exports = crudRoutes(controller);
