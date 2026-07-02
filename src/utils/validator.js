/**
 * Validates the event creation request body.
 * Returns true if valid, false if invalid.
 * @param {Object} body - Request body
 * @returns {boolean}
 */
function validateEventRequest(body) {
  if (!body) return false;
  
  const { event_type, recipient } = body;
  
  // Checks if event_type and recipient are present and are non-empty strings
  if (!event_type || typeof event_type !== 'string' || event_type.trim() === '') {
    return false;
  }
  
  if (!recipient || typeof recipient !== 'string' || recipient.trim() === '') {
    return false;
  }
  
  return true;
}

module.exports = {
  validateEventRequest
};
