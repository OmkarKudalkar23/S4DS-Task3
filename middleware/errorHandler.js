function errorHandler(err, req, res, next) {
  console.error('Unhandled error:', err);

  const statusCode = err.statusCode || 500;
  // Log full error for debugging (could be replaced with a proper logger)
  console.error(err);
  res.status(statusCode).json({ error: err.message || 'Internal Server Error' });
}

module.exports = { errorHandler };
