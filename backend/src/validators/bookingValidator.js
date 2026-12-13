const { body } = require('express-validator');

const bookTicketsValidator = [
  body('tickets')
    .custom((value) => {
      if (value === undefined || value === null || typeof value === 'boolean') {
        return false;
      }
      const num = Number(value);
      return Number.isInteger(num) && num >= 1;
    })
    .withMessage('Tickets must be a whole number greater than or equal to 1'),
];

module.exports = { bookTicketsValidator };

