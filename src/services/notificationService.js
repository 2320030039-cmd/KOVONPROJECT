const { dbOperations } = require('../db/database');

/**
 * Updates the status and timestamp of a notification.
 * @param {number} notificationId - The ID of the notification to update
 * @param {string} status - New status ('completed', 'failed')
 * @returns {Promise<void>}
 */
async function updateNotificationStatus(notificationId, status) {
  const sql = `
    UPDATE notifications 
    SET status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  try {
    await dbOperations.run(sql, [status, notificationId]);
    console.log(`[NotificationService] Updated notification ID ${notificationId} status to '${status}'`);
  } catch (error) {
    console.error(`[NotificationService] Failed to update notification ID ${notificationId} status:`, error.message);
    throw error;
  }
}

/**
 * Updates the status, increments retry count, and sets the update timestamp on failure.
 * @param {number} notificationId - The ID of the notification to update
 * @returns {Promise<void>}
 */
async function markNotificationFailed(notificationId) {
  const sql = `
    UPDATE notifications 
    SET status = 'failed', retry_count = retry_count + 1, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  try {
    await dbOperations.run(sql, [notificationId]);
    console.log(`[NotificationService] Marked notification ID ${notificationId} as 'failed' (Retry Count incremented)`);
  } catch (error) {
    console.error(`[NotificationService] Failed to mark notification ID ${notificationId} as failed:`, error.message);
    throw error;
  }
}

module.exports = {
  updateNotificationStatus,
  markNotificationFailed
};
