const express = require('express');
const eventRoutes = require('./routes/eventRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware to parse incoming JSON payloads
app.use(express.json());

// Log incoming API requests to the console
app.use((req, res, next) => {
  console.log(`[HTTP] Received ${req.method} request for ${req.url}`);
  next();
});

// Register routes under namespace /api/v1
app.use('/api/v1', eventRoutes);

// Catch-all health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', uptime: process.uptime() });
});

// Apply global error handler middleware (must be registered last)
app.use(errorHandler);

module.exports = app;
