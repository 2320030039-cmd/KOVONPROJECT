# Event-Driven Notification Dispatcher

A production-quality event intake and asynchronous notification delivery backend built using Node.js, Express, SQLite, and a custom native JavaScript in-memory queue.

## Project Overview

This service provides an ingestion pipeline for events (such as `order_placed`) that trigger notification dispatches (e.g. emails) asynchronously. When an event is posted, it is validated and persisted immediately in SQLite, then queued for processing. The system yields an immediate `202 Accepted` response back to the client, decoupling the intake layer from slow or unstable email notification senders.

A background queue worker processes queued notifications, simulating transmission with a random network latency of 500ms to 1000ms and a simulated 10% failure rate. On success or failure, statuses and retry counters are updated in the SQLite database automatically.

---

## Folder Structure

```
project-root/
├── src/
│   ├── app.js                       # Express application configuration
│   ├── server.js                    # Bootstrapping and server startup
│   ├── controllers/
│   │   └── eventController.js       # Request controller for event intake
│   ├── routes/
│   │   └── eventRoutes.js           # REST API routing
│   ├── services/
│   │   ├── eventService.js          # DB handlers for event and notification creation
│   │   ├── notificationService.js   # DB handlers for updating notification statuses
│   │   └── queueWorker.js           # In-memory queue implementation & background worker loop
│   ├── db/
│   │   ├── database.js              # Database connection and wrapper logic
│   │   └── schema.sql               # SQLite schema definition script
│   ├── middleware/
│   │   └── errorHandler.js          # Global error handler middleware
│   └── utils/
│       └── validator.js             # Request body parser validators
├── .env.example                     # Sample environment variable template
├── .gitignore                       # System-wide file ignore configurations
├── architecture-diagram.md          # Architecture flowchart using Mermaid
├── package.json                     # Dependency manifests & NPM scripts
└── README.md                        # Documentation (this file)
```

---

## Installation

Ensure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

1. Clone or copy the project files to your environment.
2. Open terminal in the root directory and install dependencies:
   ```bash
   npm install
   ```

---

## Environment Variables

Copy the sample environment file to `.env`:
```bash
copy .env.example .env
```
By default, the application runs on port `3000` and initializes the SQLite database at `database.sqlite` in the project root.

---

## Database Management

The application is configured to manage SQLite migrations automatically:
- During startup, `server.js` triggers `initializeSchema()` in `src/db/database.js`.
- It checks if the database file exists (creating it if not).
- It reads the table layouts from `src/db/schema.sql` and runs `CREATE TABLE IF NOT EXISTS` commands to construct tables:
  - **`events`**: Records the incoming event payload stringified.
  - **`notifications`**: Tracks notification tasks, channels, recipients, retry counts, and statuses (`pending`, `completed`, `failed`).

---

## How to Run

### Development Mode (with hot-reloading via Nodemon)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

---

## API Documentation

### Event Ingestion Endpoint

`POST /api/v1/events`

#### Headers
- `Content-Type: application/json`

#### Request Body
```json
{
  "event_type": "order_placed",
  "recipient": "user@example.com",
  "data": {
    "order_id": 101
  }
}
```

#### Request Validation
- `event_type` is required (string).
- `recipient` is required (string).
- If either field is missing or empty, the API yields `HTTP 400 Bad Request` with:
  ```json
  {
    "error": "event_type and recipient are required"
  }
  ```

#### Response (HTTP 202 Accepted)
```json
{
  "message": "Event accepted for processing",
  "tracking_id": 1,
  "notification_id": 1,
  "status": "pending"
}
```

---

## Queue & Worker Flow Design

1. **Intake & Queue Push**: When the controller processes a valid request, it returns a `202 Accepted` response. Before completing the request, the controller calls `queueWorker.enqueue(notificationId)`.
2. **In-Memory Queue**: Pushes the numeric notification ID onto a native JavaScript array (`[]`).
3. **Queue Worker Loop**:
   - The worker runs recursively using a non-blocking `setTimeout` checking loop.
   - If there is a task, it shifts (pops) the task ID from the array, sets a lock, and starts processing.
   - It simulates transmission with a random sleep duration of `500 - 1000 ms`.
   - It simulates a 10% network/server error using `Math.random() < 0.10`.
   - On **success**, it sets the notification status to `completed` in the SQLite DB and logs success.
   - On **failure**, it sets the status to `failed`, increments the `retry_count` column, and logs failure.
   - The loop schedules the next check immediately (if tasks exist) or after 50ms (if idle) to prevent excessive CPU consumption.

---

## Assumptions & Design Choices

- **Reliability Model**: Although SQLite provides persistent tables, the *queue itself* resides in memory. This satisfies the user requirements of not utilizing heavy message brokers (RabbitMQ/Redis/Kafka/BullMQ).
- **Atomic Database Operations**: Update statements for failures utilize atomic math (`retry_count = retry_count + 1`) to avoid data race issues if multiple worker operations occur in parallel.
- **Single-Threaded Worker Execution**: To prevent overloading SQLite write capabilities (due to potential database locking), the in-memory worker runs single-threaded, popping and executing tasks sequentially.

---

## Limitations

- **Volatile Queue**: Because the queue is in-memory, if the Node process restarts or crashes while tasks are queued, those in-flight items are lost from the queue (though they remain in the SQLite database under a `pending` status).
- **Horizontal Scaling**: Since the queue is in-memory, multiple instances of the Express service will have separate queues and cannot coordinate work. For multi-node systems, a shared broker (like Redis or PostgreSQL/SQLite queue tables) is recommended.
- **SQLite Concurrency**: SQLite writes lock the whole database. A highly concurrent application could experience database busy errors. The database wrapper contains logging to capture these errors.
