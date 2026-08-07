function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

function sanitizeUsers(users) {
  return users.map(u => sanitizeUser(u));
}

function generateId() {
  return String(Date.now());
}

module.exports = { sanitizeUser, sanitizeUsers, generateId };
