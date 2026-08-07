const jwt = require('jsonwebtoken');

const JWT_SECRET = 'taskmaster_secret_key_2024';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET);
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signToken, verifyToken, JWT_SECRET };
