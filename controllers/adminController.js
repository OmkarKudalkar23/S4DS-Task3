const UserModel = require('../models/userModel');

function sanitizeUser(user) {
  if (!user) return user;

  const { password_hash, ...safeUser } = user;
  return safeUser;
}

const AdminController = {
  async getAllUsers(req, res) {
    try {
      const users = UserModel.findAll().map(sanitizeUser);

      res.json({ users });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      if (id === req.user.id) {
        return res.status(400).json({
          error: 'Cannot delete your own account'
        });
      }

      const deleted = UserModel.delete(id);

      if (!deleted) {
        return res.status(404).json({
          error: 'User not found or cannot be deleted'
        });
      }

      res.json({ message: 'User deleted' });
    } catch (err) {
      res.status(err.statusCode || 500).json({
        error: err.message
      });
    }
  }
};

module.exports = AdminController;