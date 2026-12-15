const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/register', authController.register);
router.get('/check-username', authController.checkUsername);
router.post('/login', authController.login);
router.get('/profile', authController.getProfile);
router.post('/logout', authController.logout); // opsional

module.exports = router;
