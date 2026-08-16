const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/me', authMiddleware, UserController.getProfile);
router.put('/me', authMiddleware, UserController.updateProfile);

module.exports = router;
