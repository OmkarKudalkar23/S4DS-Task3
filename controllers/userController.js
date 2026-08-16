const UserModel = require('../models/userModel');
const bcrypt = require('bcryptjs');
const { sanitizeUser } = require('../utils/helpers');

const UserController = {
  async getProfile(req, res) {
    try {
      const user = UserModel.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user: sanitizeUser(user) });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async updateProfile(req, res) {
    try {
      const userId = req.user.id;

      const existing = UserModel.findById(userId);
      if (!existing) {
        return res.status(404).json({ error: 'User not found' });
      }

      const fields = {};

      if (req.body.username !== undefined) {
        if (typeof req.body.username !== 'string' || req.body.username.trim().length < 3) {
          return res.status(400).json({ error: 'Username must be at least 3 characters' });
        }
        fields.username = req.body.username.trim();
      }

      if (req.body.password !== undefined) {
        if (typeof req.body.password !== 'string' || req.body.password.length < 4) {
          return res.status(400).json({ error: 'Password must be at least 4 characters' });
        }
        const salt = await bcrypt.genSalt(10);
        fields.password_hash = await bcrypt.hash(req.body.password, salt);
      }

      const updated = UserModel.update(userId, fields);

      res.json({ message: 'Profile updated', user: sanitizeUser(updated) });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = UserController;
