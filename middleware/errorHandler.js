function errorHandler(err, req, res, next) {
  // Full detail is logged server-side only.
  console.error('Unhandled error:', err);

  const statusCode = err.statusCode || 500;

  // FIX (V10): never send stack traces or internal messages to the client.
  // 5xx errors return a generic message; 4xx may return their safe message.
  const message = statusCode >= 500
    ? 'Internal Server Error'
    : (err.message || 'Bad Request');

  res.status(statusCode).json({ error: message });
}

module.exports = { errorHandler };
