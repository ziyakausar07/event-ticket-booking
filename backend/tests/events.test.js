const request = require('supertest');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const prisma = require('../src/prisma/client');
const config = require('../src/config/env');

describe('Event Management API', () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const passwordHash = await bcrypt.hash('Password123!', 10);
    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@test.com',
        passwordHash,
        role: 'ADMIN',
      },
    });
    const user = await prisma.user.create({
      data: {
        name: 'Regular User',
        email: 'user@test.com',
        passwordHash,
        role: 'USER',
      },
    });

    adminToken = jwt.sign({ sub: admin.id, email: admin.email, role: admin.role }, config.jwtSecret);
    userToken = jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.jwtSecret);
  });

  const sampleEvent = {
    eventCode: 'EVT-1001',
    name: 'Tech Innovators Conference',
    description: 'Annual technology and architecture conference.',
    venue: 'Convention Center, Austin',
    category: 'Technology',
    eventDate: '2027-07-15T10:00:00.000Z',
    eventTime: '10:00',
    ticketPrice: 99.5,
    totalSeats: 100,
    imageUrl: 'https://example.com/tech.jpg',
  };

  describe('POST /api/events', () => {
    it('allows ADMIN to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'EVT-1001',
        name: 'Tech Innovators Conference',
        category: 'Technology',
        totalSeats: 100,
        availableSeats: 100,
      });
    });

    it('rejects duplicate event codes with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(sampleEvent);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...sampleEvent, name: 'Duplicate Code Event' });

      expect(res.status).toBe(409);
    });

    it('rejects regular USER from creating an event with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(sampleEvent);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'UP-CONC-1',
            name: 'Neon Lights Concert',
            description: 'Electronic music live.',
            venue: 'Arena One, Seattle',
            category: 'Concert',
            eventDate: new Date('2027-08-10T20:00:00.000Z'),
            eventTime: '20:00',
            ticketPrice: 50,
            totalSeats: 200,
            availableSeats: 200,
          },
          {
            eventCode: 'UP-TECH-2',
            name: 'Cloud Architecture Summit',
            description: 'Cloud native deep dive.',
            venue: 'Tech Hall, Boston',
            category: 'Technology',
            eventDate: new Date('2027-09-20T09:00:00.000Z'),
            eventTime: '09:00',
            ticketPrice: 180,
            totalSeats: 150,
            availableSeats: 150,
          },
          {
            eventCode: 'PAST-EVT-3',
            name: 'Past Archive Meetup',
            description: 'Already happened.',
            venue: 'Old Hall',
            category: 'Workshop',
            eventDate: new Date('2020-01-10T10:00:00.000Z'),
            eventTime: '10:00',
            ticketPrice: 25,
            totalSeats: 50,
            availableSeats: 50,
          },
        ],
      });
    });

    it('retrieves only upcoming events on GET /api/events', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(200);
      expect(res.body.events.length).toBe(2);
      expect(res.body.events.map((e) => e.eventCode)).not.toContain('PAST-EVT-3');
    });

    it('searches events by name', async () => {
      const res = await request(app).get('/api/events/search?q=Neon');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('UP-CONC-1');
    });

    it('searches events by category', async () => {
      const res = await request(app).get('/api/events/search?category=Technology');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('UP-TECH-2');
    });

    it('filters events by date range', async () => {
      const res = await request(app).get(
        '/api/events/search?startDate=2027-09-01&endDate=2027-09-30'
      );
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('UP-TECH-2');
    });

    it('filters events by minPrice and maxPrice', async () => {
      const res = await request(app).get('/api/events/search?minPrice=40&maxPrice=100');
      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].eventCode).toBe('UP-CONC-1');
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, POST /api/events/:id/add-seats', () => {
    let eventId;
    let secondEventId;

    beforeEach(async () => {
      const ev1 = await prisma.event.create({
        data: {
          ...sampleEvent,
          eventDate: new Date(sampleEvent.eventDate),
          availableSeats: sampleEvent.totalSeats,
        },
      });
      const ev2 = await prisma.event.create({
        data: {
          ...sampleEvent,
          eventCode: 'EVT-1002',
          name: 'Second Event',
          eventDate: new Date(sampleEvent.eventDate),
          availableSeats: sampleEvent.totalSeats,
        },
      });
      eventId = ev1.id;
      secondEventId = ev2.id;
    });

    it('updates an event as ADMIN and rejects duplicate eventCode on update', async () => {
      const okRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Tech Conference' });

      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Updated Tech Conference');

      const dupRes = await request(app)
        .put(`/api/events/${secondEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1001' });

      expect(dupRes.status).toBe(409);
    });

    it('adds seats as ADMIN and rejects unauthorized users', async () => {
      const forbidden = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 25 });
      expect(forbidden.status).toBe(403);

      const okRes = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.event.totalSeats).toBe(125);
      expect(okRes.body.event.availableSeats).toBe(125);
    });

    it('deletes an event as ADMIN and rejects unauthorized users', async () => {
      const forbidden = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(forbidden.status).toBe(403);

      const okRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(okRes.status).toBe(200);

      const getRes = await request(app).get(`/api/events/${eventId}`);
      expect(getRes.status).toBe(404);
    });
  });
});
