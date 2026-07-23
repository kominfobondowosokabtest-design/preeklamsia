const express = require('express');
const router = express.Router();
const controller = require('../controllers/fcm.controller');

// POST /api/fcm/send
router.post('/send', controller.send);

module.exports = router;
