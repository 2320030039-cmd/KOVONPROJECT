const eventService = require('../services/eventService');
const queueWorker = require('../services/queueWorker');
const { validateEventRequest } = require('../utils/validator');

/**
 * Handles creation of a notification event.
 */
async function createEvent(req, res, next) {
  try {
    const payload = req.body;

    // Validate request parameters
    if (!validateEventRequest(payload)) {
      return res.status(400).json({
        error: 'event_type and recipient are required'
      });
    }

    const { event_type, recipient } = payload;

    // Step 1: Insert event into database (payload stored as JSON string)
    const eventId = await eventService.saveEvent(event_type, payload);

    // Step 2: Create a pending notification record
    const notificationId = await eventService.saveNotification(eventId, recipient);

    // Step 3: Push notification task to in-memory queue
    queueWorker.enqueue(notificationId);

    // Step 4: Immediately return HTTP 202 Accepted
    return res.status(202).json({
      message: 'Event accepted for processing',
      tracking_id: eventId,
      notification_id: notificationId,
      status: 'pending'
    });

  } catch (error) {
    // Pass database/queue failures to the global error handler
    console.error('[EventController] Error during event intake:', error.message);
    return next(error);
  }
}

module.exports = {
  createEvent
};
