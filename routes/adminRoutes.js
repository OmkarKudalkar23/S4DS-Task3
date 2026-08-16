const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

router.get('/admin/users', authMiddleware, adminMiddleware, AdminController.getAllUsers);
// FIX (V6): deleting a user now requires the admin role, not just any valid token.
router.delete('/admin/users/:id', authMiddleware, adminMiddleware, AdminController.deleteUser);

module.exports = router;
