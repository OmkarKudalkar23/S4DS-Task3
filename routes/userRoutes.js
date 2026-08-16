const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/me', authMiddleware, UserController.getProfile);
// FIX (V4): editing your profile now requires authentication.
router.put('/me', authMiddleware, UserController.updateProfile);

module.exports = router;
