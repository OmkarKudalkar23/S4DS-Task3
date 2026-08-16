const UserModel = require('../models/userModel');
const { sanitizeUsers } = require('../utils/helpers');

const AdminController = {
  async getAllUsers(req, res) {
    try {
      const users = UserModel.findAll();
      // FIX (V9): never expose password hashes, even to admins.
      res.json({ users: sanitizeUsers(users) });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      if (id === req.user.id) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
      }

      const deleted = UserModel.delete(id);
      if (!deleted) {
        return res.status(404).json({ error: 'User not found or cannot be deleted' });
      }

      res.json({ message: 'User deleted' });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = AdminController;
