const AuthService = require('../services/authService');
const { validateRegisterInput, validateLoginInput } = require('../utils/validators');

const AuthController = {
  async register(req, res) {
    try {
      const errors = validateRegisterInput(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ errors });
      }

      // FIX (V3): only username and password are taken from the request.
      // 'role' is intentionally ignored so a visitor cannot self-assign admin.
      const { username, password } = req.body;

      const result = await AuthService.register({ username, password });

      res.status(201).json({
        message: 'User registered successfully',
        ...result
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async login(req, res) {
    try {
      const errors = validateLoginInput(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ errors });
      }

      const { username, password } = req.body;

      const result = await AuthService.login({ username, password });

      res.json({
        message: 'Login successful',
        ...result
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = AuthController;
