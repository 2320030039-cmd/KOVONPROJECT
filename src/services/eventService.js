const { dbOperations } = require('../db/database');

/**
 * Saves the incoming event in the database.
 * @param {string} eventType - Type of the event (e.g. 'order_placed')
 * @param {Object} payload - The complete request payload to store
 * @returns {Promise<number>} The ID of the inserted event
 */
async function saveEvent(eventType, payload) {
  const sql = `INSERT INTO events (event_type, payload) VALUES (?, ?)`;
  const serializedPayload = JSON.stringify(payload);
  
  try {
    const result = await dbOperations.run(sql, [eventType, serializedPayload]);
    console.log(`[EventService] Event stored in database with ID: ${result.id}`);
    return result.id;
  } catch (error) {
    console.error('[EventService] Failed to save event:', error.message);
    throw error;
  }
}

/**
 * Creates a pending notification task related to an event.
 * @param {number} eventId - The referenced event ID
 * @param {string} recipient - Recipient identifier (e.g., email address)
 * @returns {Promise<number>} The ID of the inserted notification
 */
async function saveNotification(eventId, recipient) {
  const sql = `
    INSERT INTO notifications (event_id, recipient, channel, status, retry_count)
    VALUES (?, ?, ?, ?, ?)
  `;
  const params = [
    eventId,
    recipient,
    'email',    // default channel
    'pending',  // initial status
    0           // initial retry_count
  ];

  try {
    const result = await dbOperations.run(sql, params);
    console.log(`[EventService] Notification created with ID: ${result.id} for event ID: ${eventId}`);
    return result.id;
  } catch (error) {
    console.error('[EventService] Failed to save notification:', error.message);
    throw error;
  }
}

module.exports = {
  saveEvent,
  saveNotification
};
