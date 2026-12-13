const crypto = require('crypto');
const prisma = require('../prisma/client');
const AppError = require('../utils/AppError');

function serializeBooking(booking) {
  return {
    ...booking,
    unitPrice: Number(booking.unitPrice),
    totalPrice: Number(booking.totalPrice),
    ...(booking.event
      ? {
          event: {
            ...booking.event,
            ticketPrice:
              booking.event.ticketPrice !== undefined
                ? Number(booking.event.ticketPrice)
                : undefined,
          },
        }
      : {}),
  };
}

function generateBookingRef() {
  return `EVT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

async function bookTickets({ userId, eventId, tickets }) {
  const quantity = Number(tickets);
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new AppError('Tickets must be a whole number greater than or equal to 1', 400);
  }

  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (new Date(event.eventDate) <= new Date()) {
      throw new AppError('Cannot book tickets for an event that has already started', 400);
    }

    // Atomic conditional decrement prevents overselling under concurrent requests
    const decremented = await tx.event.updateMany({
      where: {
        id: eventId,
        availableSeats: { gte: quantity },
      },
      data: {
        availableSeats: { decrement: quantity },
      },
    });

    if (decremented.count === 0) {
      const latest = await tx.event.findUnique({
        where: { id: eventId },
        select: { availableSeats: true },
      });
      const remaining = latest ? latest.availableSeats : 0;
      throw new AppError(
        `Insufficient seats available. Only ${remaining} seat(s) remaining.`,
        409
      );
    }

    const unitPrice = Number(event.ticketPrice);
    const totalPrice = Number((unitPrice * quantity).toFixed(2));

    return tx.booking.create({
      data: {
        bookingRef: generateBookingRef(),
        userId,
        eventId,
        tickets: quantity,
        unitPrice,
        totalPrice,
        status: 'CONFIRMED',
      },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            eventDate: true,
            eventTime: true,
            ticketPrice: true,
            imageUrl: true,
          },
        },
      },
    });
  });

  return serializeBooking(booking);
}

async function getMyBookings(userId) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: 'desc' },
    include: {
      event: {
        select: {
          id: true,
          eventCode: true,
          name: true,
          venue: true,
          category: true,
          eventDate: true,
          eventTime: true,
          ticketPrice: true,
          imageUrl: true,
        },
      },
    },
  });

  return bookings.map(serializeBooking);
}

async function cancelBooking({ userId, bookingId }) {
  const updatedBooking = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: {
        event: true,
      },
    });

    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.userId !== userId) {
      throw new AppError('Forbidden: you can only cancel your own bookings', 403);
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError('This booking has already been cancelled', 409);
    }

    if (new Date(booking.event.eventDate) <= new Date()) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        availableSeats: { increment: booking.tickets },
      },
    });

    return tx.booking.update({
      where: { id: bookingId },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            eventDate: true,
            eventTime: true,
            ticketPrice: true,
            imageUrl: true,
          },
        },
      },
    });
  });

  return serializeBooking(updatedBooking);
}

module.exports = {
  bookTickets,
  getMyBookings,
  cancelBooking,
};

