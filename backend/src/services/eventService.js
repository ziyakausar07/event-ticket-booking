const prisma = require('../prisma/client');
const AppError = require('../utils/AppError');

function serializeEvent(event) {
  return {
    ...event,
    ticketPrice: Number(event.ticketPrice),
  };
}

function buildSortOrder(sort) {
  switch (sort) {
    case 'date_desc':
      return { eventDate: 'desc' };
    case 'price_asc':
      return { ticketPrice: 'asc' };
    case 'price_desc':
      return { ticketPrice: 'desc' };
    case 'date_asc':
    default:
      return { eventDate: 'asc' };
  }
}

async function createEvent(data) {
  const existing = await prisma.event.findUnique({
    where: { eventCode: data.eventCode },
  });
  if (existing) {
    throw new AppError('An event with this event code already exists', 409);
  }

  const event = await prisma.event.create({
    data: {
      eventCode: data.eventCode,
      name: data.name,
      description: data.description,
      venue: data.venue,
      category: data.category,
      eventDate: new Date(data.eventDate),
      eventTime: data.eventTime,
      ticketPrice: Number(data.ticketPrice),
      totalSeats: Number(data.totalSeats),
      availableSeats: Number(data.totalSeats),
      imageUrl: data.imageUrl || null,
    },
  });

  return serializeEvent(event);
}

async function listEvents({ page = 1, limit = 12, sort = 'date_asc', includePast = false }) {
  const skip = (Number(page) - 1) * Number(limit);
  const where = includePast ? {} : { eventDate: { gte: new Date() } };

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: buildSortOrder(sort),
      skip,
      take: Number(limit),
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events: events.map(serializeEvent),
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)) || 1,
    },
  };
}

async function searchEvents(query) {
  const {
    q,
    venue,
    category,
    startDate,
    endDate,
    minPrice,
    maxPrice,
    sort = 'date_asc',
    page = 1,
    limit = 12,
    includePast = 'false',
  } = query;

  const where = {};

  if (includePast !== 'true') {
    where.eventDate = { gte: new Date() };
  }

  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { venue: { contains: q, mode: 'insensitive' } },
      { eventCode: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (venue) {
    where.venue = { contains: venue, mode: 'insensitive' };
  }

  if (category && category !== 'All') {
    where.category = category;
  }

  if (startDate || endDate) {
    where.eventDate = where.eventDate || {};
    if (startDate) {
      where.eventDate.gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);
      where.eventDate.lte = end;
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    where.ticketPrice = { ...(where.ticketPrice || {}), gte: Number(minPrice) };
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    where.ticketPrice = { ...(where.ticketPrice || {}), lte: Number(maxPrice) };
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where,
      orderBy: buildSortOrder(sort),
      skip,
      take: Number(limit),
    }),
    prisma.event.count({ where }),
  ]);

  return {
    events: events.map(serializeEvent),
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)) || 1,
    },
  };
}

async function getEventById(id) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return serializeEvent(event);
}

async function updateEvent(id, data) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  if (data.eventCode && data.eventCode !== existing.eventCode) {
    const duplicate = await prisma.event.findUnique({
      where: { eventCode: data.eventCode },
    });
    if (duplicate) {
      throw new AppError('An event with this event code already exists', 409);
    }
  }

  const updateData = {};
  const allowedFields = [
    'eventCode',
    'name',
    'description',
    'venue',
    'category',
    'eventTime',
    'imageUrl',
  ];
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] = data[field];
    }
  }

  if (data.eventDate !== undefined) {
    updateData.eventDate = new Date(data.eventDate);
  }
  if (data.ticketPrice !== undefined) {
    updateData.ticketPrice = Number(data.ticketPrice);
  }
  if (data.totalSeats !== undefined) {
    const newTotal = Number(data.totalSeats);
    const bookedSeats = existing.totalSeats - existing.availableSeats;
    if (newTotal < bookedSeats) {
      throw new AppError(
        `Total seats cannot be less than already booked seats (${bookedSeats})`,
        400
      );
    }
    updateData.totalSeats = newTotal;
    updateData.availableSeats = newTotal - bookedSeats;
  }

  const updated = await prisma.event.update({
    where: { id },
    data: updateData,
  });

  return serializeEvent(updated);
}

async function deleteEvent(id) {
  const existing = await prisma.event.findUnique({
    where: { id },
    include: { _count: { select: { bookings: true } } },
  });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }
  if (existing._count.bookings > 0) {
    throw new AppError('Cannot delete an event that has existing bookings', 409);
  }

  await prisma.event.delete({ where: { id } });
  return { message: 'Event deleted successfully' };
}

async function addSeats(id, seatsToAdd) {
  const count = Number(seatsToAdd);
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      totalSeats: { increment: count },
      availableSeats: { increment: count },
    },
  });

  return serializeEvent(updated);
}

module.exports = {
  createEvent,
  listEvents,
  searchEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addSeats,
};

