const jwt = require('jsonwebtoken');

// FIX (V1, V2): secret is loaded from the environment, never hardcoded in source.
// The app refuses to start with a missing or weak secret, so a forgeable token
// can never ship by accident.
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error(
    'JWT_SECRET is missing or too weak. Set a random secret of at least 32 characters ' +
    'in the environment (copy .env.example to .env). See SECURITY.md.'
  );
}

// FIX (V2): tokens now expire. Configurable, defaults to 1 hour.
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

function signToken(payload) {
  // Pin the algorithm so a token can only ever be an HS256 token we issued.
  return jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  // FIX: restrict accepted algorithms -> blocks algorithm-confusion / alg:none attacks.
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
}

// NOTE: JWT_SECRET is deliberately NOT exported anymore.
module.exports = { signToken, verifyToken };
