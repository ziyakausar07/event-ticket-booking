const { body } = require('express-validator');

const VALID_CATEGORIES = [
  'Concert',
  'Conference',
  'Sports',
  'Theatre',
  'Workshop',
  'Technology',
  'Other',
];

const createEventValidator = [
  body('eventCode')
    .trim()
    .notEmpty()
    .withMessage('Event code is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Event code must be between 2 and 50 characters'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Event name is required')
    .isLength({ min: 3, max: 150 })
    .withMessage('Event name must be between 3 and 150 characters'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('category')
    .trim()
    .isIn(VALID_CATEGORIES)
    .withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
  body('eventDate').isISO8601().withMessage('Valid event date (ISO8601) is required'),
  body('eventTime')
    .trim()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Event time must be in HH:mm format'),
  body('ticketPrice')
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be a non-negative number'),
  body('totalSeats')
    .isInt({ min: 1 })
    .withMessage('Total seats must be a whole number of at least 1'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .isURL()
    .withMessage('Image URL must be a valid URL'),
];

const updateEventValidator = [
  body('eventCode')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Event code must be between 2 and 50 characters'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Event name must be between 3 and 150 characters'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('venue').optional().trim().notEmpty().withMessage('Venue cannot be empty'),
  body('category')
    .optional()
    .trim()
    .isIn(VALID_CATEGORIES)
    .withMessage(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`),
  body('eventDate').optional().isISO8601().withMessage('Valid event date is required'),
  body('eventTime')
    .optional()
    .trim()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('Event time must be in HH:mm format'),
  body('ticketPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Ticket price must be a non-negative number'),
  body('totalSeats')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Total seats must be a whole number of at least 1'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .isURL()
    .withMessage('Image URL must be a valid URL'),
];

const addSeatsValidator = [
  body('seats')
    .isInt({ min: 1 })
    .withMessage('Seats to add must be a whole number of at least 1'),
];

module.exports = {
  VALID_CATEGORIES,
  createEventValidator,
  updateEventValidator,
  addSeatsValidator,
};

