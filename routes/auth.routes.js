const express = require('express');
const router = express.Router();
const controller = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth');

router.post('/login', controller.login);
router.post('/register', controller.register);
router.get('/me', verifyToken, controller.me);
router.put('/fcm-token', verifyToken, controller.updateFcmToken);

module.exports = router;
