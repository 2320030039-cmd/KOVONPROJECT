const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');

// POST /api/v1/events - Ingests a new notification event
router.post('/events', eventController.createEvent);

module.exports = router;
