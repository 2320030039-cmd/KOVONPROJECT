/**
 * Global error handling middleware.
 * Catches all errors and returns a consistent HTTP 500 response.
 */
function errorHandler(err, req, res, next) {
  // Log the detailed error message internally for debugging
  console.error('[Error Handler] Caught exception:', err);

  // If the headers are already sent, delegate to the default Express error handler
  if (res.headersSent) {
    return next(err);
  }

  // Handle specific SyntaxError for invalid JSON body parsing
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON payload format'
    });
  }

  // Return standard HTTP 500 for unhandled exceptions, database or queue failures
  return res.status(500).json({
    error: 'Internal server error'
  });
}

module.exports = errorHandler;
