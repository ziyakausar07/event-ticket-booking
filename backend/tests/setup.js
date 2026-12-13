const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key-for-tdd-only-32chars';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

const prisma = require('../src/prisma/client');

afterAll(async () => {
  await prisma.$disconnect();
});
