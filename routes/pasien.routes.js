const express = require('express');
const crudRoutes = require('./_crudRoutes');
const controller = require('../controllers/pasien.controller');
const { getProfil } = require('../controllers/Pasienprofil.controller');

const router = express.Router();

router.get('/:id/profil', getProfil);

router.use('/', crudRoutes(controller));

module.exports = router;