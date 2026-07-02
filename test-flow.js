const http = require('http');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

// Ensure database file is empty/clean for this test run
const dbFile = path.resolve(__dirname, process.env.DATABASE_PATH || 'database.sqlite');
try {
  const fs = require('fs');
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
  }
} catch (err) {}

const app = require('./src/app');
const { initializeSchema } = require('./src/db/database');
const queueWorker = require('./src/services/queueWorker');

const PORT = 3009; // Use unique port for tests

async function runTest() {
  console.log('1. Starting Application Server and Database...');
  await initializeSchema();
  queueWorker.startWorker();

  const server = app.listen(PORT, async () => {
    console.log(`Server listening on port ${PORT}.\n`);

    console.log('2. Sending POST /api/v1/events request...');
    const postData = JSON.stringify({
      event_type: 'order_placed',
      recipient: 'pranav@example.com',
      data: { order_id: 101 }
    });

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: '/api/v1/events',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => body += chunk);
      res.on('end', async () => {
        console.log('\n=== API RESPONSE ===');
        console.log(`Status Code: ${res.statusCode}`);
        console.log(`Body:`, JSON.parse(body));
        console.log('====================\n');

        console.log('3. Waiting for Queue Worker to finish async delivery (1.5 seconds)...');
        await new Promise((resolve) => setTimeout(resolve, 1500));

        console.log('\n4. Checking SQLite database contents directly...');
        const db = new sqlite3.Database(dbFile, sqlite3.OPEN_READONLY, (err) => {
          if (err) console.error(err);
        });

        db.all("SELECT * FROM events", [], (err, events) => {
          if (err) throw err;
          console.log('\n--- EVENTS TABLE ---');
          console.table(events);

          db.all("SELECT * FROM notifications", [], (err, notifications) => {
            if (err) throw err;
            console.log('\n--- NOTIFICATIONS TABLE ---');
            console.table(notifications);
            db.close();

            console.log('\nTest flow complete. Shutting down server...');
            server.close(() => {
              process.exit(0);
            });
          });
        });
      });
    });

    req.on('error', (e) => {
      console.error('Request failed:', e.message);
      process.exit(1);
    });

    req.write(postData);
    req.end();
  });
}

runTest().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
