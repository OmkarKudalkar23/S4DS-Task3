const bcrypt = require('bcryptjs');
const UserModel = require('../models/userModel');
const { signToken } = require('../utils/jwt');

const AuthService = {
  async register({ username, password }) {
    const existing = UserModel.findByUsername(username);

    if (existing) {
      const err = new Error('Username already taken');
      err.statusCode = 409;
      throw err;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = UserModel.create({
      username,
      passwordHash,
      role: 'user'
    });

    const token = signToken({
      id: user.id,
      username: user.username,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      },
      token
    };
  },

  async login({ username, password }) {
    const user = UserModel.findByUsername(username);

    if (!user) {
      const err = new Error('Invalid username or password');
      err.statusCode = 401;
      throw err;
    }

    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      const err = new Error('Invalid username or password');
      err.statusCode = 401;
      throw err;
    }

    const token = signToken({
      id: user.id,
      username: user.username,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      },
      token
    };
  }
};

module.exports = AuthService;
