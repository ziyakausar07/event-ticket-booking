const app = require('./app');
const config = require('./config/env');
const prisma = require('./prisma/client');

async function startServer() {
  try {
    await prisma.$connect();
    const server = app.listen(config.port, () => {
      console.log(`Server running on http://localhost:${config.port} (${config.nodeEnv})`);
    });

    const shutdown = async () => {
      await prisma.$disconnect();
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();

