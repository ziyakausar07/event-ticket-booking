const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authenticate, bookingController.getMyBookings);
router.post('/:id/cancel', authenticate, bookingController.cancel);

module.exports = router;

