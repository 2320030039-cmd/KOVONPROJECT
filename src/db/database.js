const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Determine database file path from environment variables or default to root folder
const dbPath = path.resolve(
  process.env.DATABASE_PATH || path.join(__dirname, '../../database.sqlite')
);

console.log(`[Database] Initializing SQLite database at: ${dbPath}`);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('[Database] Failed to open SQLite database connection:', err.message);
    process.exit(1);
  }
  console.log('[Database] Database connection opened successfully.');
});

// Wrap DB operations in Promises for async/await support
const dbOperations = {
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  },

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  },

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  },

  exec(sql) {
    return new Promise((resolve, reject) => {
      db.exec(sql, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
};

/**
 * Initializes the database schemas using the schema.sql file.
 */
async function initializeSchema() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    await dbOperations.exec(schemaSql);
    console.log('[Database] Database tables schema initialized successfully.');
  } catch (error) {
    console.error('[Database] Error reading or executing schema.sql:', error.message);
    throw error;
  }
}

module.exports = {
  db,
  dbOperations,
  initializeSchema
};
