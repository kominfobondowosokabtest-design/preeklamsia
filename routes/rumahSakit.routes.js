const express = require('express');
const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/rumahSakit.controller');

const router = express.Router();

router.get('/terdekat', controller.getTerdekat);

router.use('/', crudRoutes(controller));

module.exports = router;
