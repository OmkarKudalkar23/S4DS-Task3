function validateRegisterInput(body) {
  const errors = [];

  if (!body.username || typeof body.username !== 'string' || body.username.trim().length < 3) {
    errors.push('Username must be at least 3 characters');
  }

  // HARDENING: raise minimum password length from 4 to 8.
  if (!body.password || typeof body.password !== 'string' || body.password.length < 8) {
    errors.push('Password must be at least 8 characters');
  }

  return errors;
}

function validateLoginInput(body) {
  const errors = [];

  if (!body.username || !body.password) {
    errors.push('Username and password are required');
  }

  return errors;
}

function validateTaskInput(body) {
  const errors = [];

  if (!body.title || typeof body.title !== 'string' || body.title.trim().length === 0) {
    errors.push('Title is required');
  }

  return errors;
}

module.exports = { validateRegisterInput, validateLoginInput, validateTaskInput };
