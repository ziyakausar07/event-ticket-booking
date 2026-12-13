const prisma = require('../prisma/client');

async function getAdminDashboardStats() {
  const [totalEvents, totalBookings, totalUsers, confirmedAggregate, recentBookings, events] =
    await Promise.all([
      prisma.event.count(),
      prisma.booking.count(),
      prisma.user.count(),
      prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: {
          tickets: true,
          totalPrice: true,
        },
      }),
      prisma.booking.findMany({
        take: 10,
        orderBy: { bookedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: { select: { id: true, eventCode: true, name: true, eventDate: true } },
        },
      }),
      prisma.event.findMany({
        orderBy: { eventDate: 'asc' },
        select: {
          id: true,
          eventCode: true,
          name: true,
          category: true,
          eventDate: true,
          totalSeats: true,
          availableSeats: true,
          ticketPrice: true,
        },
      }),
    ]);

  const ticketsSold = confirmedAggregate._sum.tickets || 0;
  const revenue = Number(confirmedAggregate._sum.totalPrice || 0);

  return {
    summary: {
      totalEvents,
      totalBookings,
      totalUsers,
      ticketsSold,
      revenue,
    },
    recentBookings,
    eventStats: events.map((ev) => ({
      ...ev,
      ticketPrice: Number(ev.ticketPrice),
      ticketsSold: ev.totalSeats - ev.availableSeats,
      occupancyRate:
        ev.totalSeats > 0
          ? Math.round(((ev.totalSeats - ev.availableSeats) / ev.totalSeats) * 100)
          : 0,
    })),
  };
}

module.exports = { getAdminDashboardStats };

