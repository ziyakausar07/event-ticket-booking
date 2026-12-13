const bookingService = require('../services/bookingService');

async function book(req, res, next) {
  try {
    const booking = await bookingService.bookTickets({
      userId: req.user.id,
      eventId: req.params.id,
      tickets: req.body.tickets,
    });
    return res.status(201).json({ booking });
  } catch (err) {
    return next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const bookings = await bookingService.getMyBookings(req.user.id);
    return res.status(200).json({ bookings });
  } catch (err) {
    return next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const booking = await bookingService.cancelBooking({
      userId: req.user.id,
      bookingId: req.params.id,
    });
    return res.status(200).json({ booking });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  book,
  getMyBookings,
  cancel,
};

