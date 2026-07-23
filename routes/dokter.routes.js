const express = require('express');
const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/dokter.controller');

const router = express.Router();

// Route khusus HARUS didaftarkan sebelum route CRUD generik (GET /:id).
router.get('/terdekat', controller.getTerdekat);

// Endpoint: /api/dokter (CRUD standar: GET /, GET /:id, POST /, PUT /:id, DELETE /:id)
router.use('/', crudRoutes(controller));

module.exports = router;
