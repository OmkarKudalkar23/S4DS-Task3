const UserModel = require('../models/userModel');
const { sanitizeUser } = require('../utils/helpers');
const bcrypt = require('bcryptjs');

const UserController = {
  async getProfile(req, res) {
    try {
      const user = UserModel.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // FIX (V9): strip password_hash before returning.
      res.json({ user: sanitizeUser(user) });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async updateProfile(req, res) {
    try {
      // FIX (V4): identity comes ONLY from the verified token, never from the body.
      // This closes the unauthenticated-takeover and IDOR holes at once.
      const userId = req.user.id;

      const existing = UserModel.findById(userId);
      if (!existing) {
        return res.status(404).json({ error: 'User not found' });
      }

      const fields = {};

      if (req.body.username) {
        fields.username = String(req.body.username);
      }

      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        fields.password_hash = await bcrypt.hash(req.body.password, salt);
      }

      // FIX (V3/V4): 'role' is deliberately NOT updatable here.
      // A user can never change their own privilege level via self-service profile edit.

      const updated = UserModel.update(userId, fields);

      res.json({ message: 'Profile updated', user: sanitizeUser(updated) });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = UserController;
