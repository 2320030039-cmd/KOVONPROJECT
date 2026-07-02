const notificationService = require('./notificationService');

// Native JavaScript in-memory queue
const queue = [];
let isProcessing = false;

/**
 * Pushes a notification ID onto the processing queue.
 * @param {number} notificationId - The ID of the notification to process
 */
function enqueue(notificationId) {
  queue.push(notificationId);
  console.log(`[Queue] Task queued. Notification ID: ${notificationId}. Current Queue Length: ${queue.length}`);
}

/**
 * Simulates a delay for sending a notification.
 * Delays between 500ms and 1000ms.
 * @returns {Promise<void>}
 */
function simulateSendDelay() {
  const delay = Math.floor(Math.random() * (1000 - 500 + 1)) + 500;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Process a single task from the queue.
 * @param {number} notificationId 
 */
async function processTask(notificationId) {
  console.log(`[Worker] Notification processing. ID: ${notificationId}`);
  
  try {
    // 1. Simulate sending time delay
    await simulateSendDelay();

    // 2. Simulate 10% failure rate
    const isFailure = Math.random() < 0.10;

    if (isFailure) {
      // Mark as failed and increment retry_count
      await notificationService.markNotificationFailed(notificationId);
      console.log(`[Worker] Notification failed. ID: ${notificationId}`);
    } else {
      // Mark as completed
      await notificationService.updateNotificationStatus(notificationId, 'completed');
      console.log(`[Worker] Notification completed. ID: ${notificationId}`);
    }
  } catch (error) {
    console.error(`[Worker] Exception while processing notification ID ${notificationId}:`, error.message);
  }
}

/**
 * Worker loop that continuously checks the queue for tasks.
 * It uses a non-blocking check to execute jobs sequentially.
 */
async function workerLoop() {
  if (queue.length > 0 && !isProcessing) {
    isProcessing = true;
    const notificationId = queue.shift();
    
    try {
      await processTask(notificationId);
    } catch (error) {
      console.error('[Worker] Loop error processing task:', error.message);
    } finally {
      isProcessing = false;
    }
  }
  
  // Continuously check the queue (never stop)
  // Use a small timeout of 50ms when idle to avoid event loop CPU starvation
  const delay = queue.length > 0 && !isProcessing ? 0 : 50;
  setTimeout(workerLoop, delay);
}

/**
 * Starts the background queue worker.
 */
function startWorker() {
  console.log('[Worker] Worker started. Monitoring queue...');
  workerLoop();
}

module.exports = {
  enqueue,
  startWorker,
  queue // Exposed for testing/debugging if needed
};
