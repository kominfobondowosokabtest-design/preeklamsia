const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/tutorialEdukasi.controller');

// Endpoint: /api/tutorial-edukasi
module.exports = crudRoutes(controller);
