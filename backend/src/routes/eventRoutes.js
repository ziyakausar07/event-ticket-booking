const express = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const {
  createEventValidator,
  updateEventValidator,
  addSeatsValidator,
} = require('../validators/eventValidator');
const { bookTicketsValidator } = require('../validators/bookingValidator');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', eventController.list);
router.get('/search', eventController.search);
router.get('/:id', eventController.getById);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  createEventValidator,
  validate,
  eventController.create
);
router.put(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  updateEventValidator,
  validate,
  eventController.update
);
router.delete('/:id', authenticate, authorize('ADMIN'), eventController.remove);
router.post(
  '/:id/add-seats',
  authenticate,
  authorize('ADMIN'),
  addSeatsValidator,
  validate,
  eventController.addSeats
);
router.post(
  '/:id/book',
  authenticate,
  bookTicketsValidator,
  validate,
  bookingController.book
);

module.exports = router;

