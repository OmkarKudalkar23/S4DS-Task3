const UserModel = require('../models/userModel');
const bcrypt = require('bcryptjs');

const UserController = {
  async getProfile(req, res) {
    try {
      const user = UserModel.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async updateProfile(req, res) {
    try {
      const userId = req.user.id

      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }

      const existing = UserModel.findById(userId);
      if (!existing) {
        return res.status(404).json({ error: 'User not found' });
      }

      const fields = {};

      if (req.body.username) {
        fields.username = req.body.username;
      }

      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        fields.password_hash = await bcrypt.hash(req.body.password, salt);
      }



      const updated = UserModel.update(userId, fields);

      res.json({
        user: {
          id: updated.id,
          username: updated.username,
          role: updated.role
        }
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = UserController;
