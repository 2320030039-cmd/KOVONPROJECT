// Load environment variables from .env if present
require('dotenv').config();

const app = require('./app');
const { initializeSchema } = require('./db/database');
const queueWorker = require('./services/queueWorker');

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  try {
    // 1. Initialize SQLite Database Tables
    await initializeSchema();

    // 2. Start the background Queue Worker
    queueWorker.startWorker();

    // 3. Start the Express HTTP server
    app.listen(PORT, () => {
      console.log(`[Server] Dispatcher service started successfully.`);
      console.log(`[Server] Listening at http://localhost:${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('[Server] Critical failure during startup:', error.message);
    process.exit(1);
  }
}

// Start application bootstrap
bootstrap();
