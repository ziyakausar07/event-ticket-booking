const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const prisma = require('../src/prisma/client');

describe('Authentication & Authorization API', () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with USER role and returns a JWT token without passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('never allows self-assigning ADMIN role during public registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.message).toMatch(/already/i);
    });

    it('rejects invalid email format with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'Password123!',
      });

      expect(res.status).toBe(400);
    });

    it('rejects weak/short password with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Short Pass',
        email: 'short@example.com',
        password: '123',
      });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      await prisma.user.create({
        data: {
          name: 'Bob Smith',
          email: 'bob@example.com',
          passwordHash,
          role: 'USER',
        },
      });
    });

    it('logs in successfully with valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe('bob@example.com');
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects incorrect password with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('Protected routes & RBAC', () => {
    it('rejects missing authentication token with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('rejects invalid authentication token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('rejects non-admin user from admin-only endpoints with 403', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(res.status).toBe(403);
    });
  });
});
