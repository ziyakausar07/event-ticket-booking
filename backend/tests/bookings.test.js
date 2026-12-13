const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/prisma/client');
const config = require('../src/config/env');

describe('Ticket Booking & Cancellation API', () => {
  let user1Token;
  let user2Token;
  let upcomingEvent;
  let pastEvent;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('Password123!', 10);
    const user1 = await prisma.user.create({
      data: { name: 'User One', email: 'u1@test.com', passwordHash, role: 'USER' },
    });
    const user2 = await prisma.user.create({
      data: { name: 'User Two', email: 'u2@test.com', passwordHash, role: 'USER' },
    });

    user1Token = jwt.sign({ sub: user1.id, email: user1.email, role: user1.role }, config.jwtSecret);
    user2Token = jwt.sign({ sub: user2.id, email: user2.email, role: user2.role }, config.jwtSecret);

    upcomingEvent = await prisma.event.create({
      data: {
        eventCode: 'BOOK-UP-1',
        name: 'Upcoming Jazz Night',
        description: 'Live jazz quartet.',
        venue: 'Blue Note Hall',
        category: 'Concert',
        eventDate: new Date('2027-10-15T20:00:00.000Z'),
        eventTime: '20:00',
        ticketPrice: 45.5,
        totalSeats: 10,
        availableSeats: 10,
      },
    });

    pastEvent = await prisma.event.create({
      data: {
        eventCode: 'BOOK-PAST-1',
        name: 'Past Tech Talk',
        description: 'Already started/ended.',
        venue: 'Old Auditorium',
        category: 'Technology',
        eventDate: new Date('2020-05-01T10:00:00.000Z'),
        eventTime: '10:00',
        ticketPrice: 30,
        totalSeats: 10,
        availableSeats: 10,
      },
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('rejects unauthenticated booking with 401', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('books 1 ticket successfully and decreases availableSeats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        tickets: 1,
        unitPrice: 45.5,
        totalPrice: 45.5,
        status: 'CONFIRMED',
      });
      expect(res.body.booking.bookingRef).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(updatedEvent.availableSeats).toBe(9);
    });

    it('books multiple tickets and calculates totalPrice accurately', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking.tickets).toBe(3);
      expect(res.body.booking.totalPrice).toBe(136.5);

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(updatedEvent.availableSeats).toBe(7);
    });

    it('rejects zero, negative, and decimal ticket quantities without modifying seats', async () => {
      for (const invalidQty of [0, -2, 1.5]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvent.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: invalidQty });
        expect(res.status).toBe(400);
      }

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(updatedEvent.availableSeats).toBe(10);
    });

    it('rejects booking when insufficient seats are available and leaves seats unchanged', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(409);

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(updatedEvent.availableSeats).toBe(10);
    });

    it('rejects booking for past events', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);

      const updatedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(updatedEvent.availableSeats).toBe(10);
    });

    it('prevents overselling under concurrent booking attempts', async () => {
      const scarceEvent = await prisma.event.create({
        data: {
          eventCode: 'SCARCE-1',
          name: 'Limited VIP Workshop',
          description: 'Only 5 seats.',
          venue: 'Studio A',
          category: 'Workshop',
          eventDate: new Date('2027-11-01T14:00:00.000Z'),
          eventTime: '14:00',
          ticketPrice: 100,
          totalSeats: 5,
          availableSeats: 5,
        },
      });

      const attempts = [user1Token, user2Token, user1Token, user2Token].map((token) =>
        request(app)
          .post(`/api/events/${scarceEvent.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 3 })
      );

      const results = await Promise.all(attempts);
      const successes = results.filter((r) => r.status === 201);
      const conflicts = results.filter((r) => r.status === 409);

      expect(successes).toHaveLength(1);
      expect(conflicts).toHaveLength(3);

      const finalEvent = await prisma.event.findUnique({ where: { id: scarceEvent.id } });
      expect(finalEvent.availableSeats).toBe(2);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('cancels a booking, restores seats, and keeps cancelled booking in history', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');

      const afterEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(afterEvent.availableSeats).toBe(10);

      const historyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.bookings).toHaveLength(1);
      expect(historyRes.body.bookings[0].status).toBe('CANCELLED');
    });

    it('rejects cancellation by another user with 403', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(403);
    });

    it('rejects duplicate cancellation', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.booking.id;

      await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(secondCancel.status).toBe(409);

      const afterEvent = await prisma.event.findUnique({ where: { id: upcomingEvent.id } });
      expect(afterEvent.availableSeats).toBe(10);
    });

    it('rejects cancellation after the event has started', async () => {
      const user1 = await prisma.user.findUnique({ where: { email: 'u1@test.com' } });
      const pastBooking = await prisma.booking.create({
        data: {
          bookingRef: 'EVT-PAST99',
          userId: user1.id,
          eventId: pastEvent.id,
          tickets: 2,
          unitPrice: 30,
          totalPrice: 60,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${pastBooking.id}/cancel`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(400);
    });
  });
});
