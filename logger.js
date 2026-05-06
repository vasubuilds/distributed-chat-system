require('dotenv').config();
const http = require('http');
const app = require('./app');
const { initWebSocketServer } = require('./ws/wsServer');
const { connectRedis } = require('./config/redis');
const { connectDB } = require('./config/database');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  try {
    await connectDB();
    logger.info('PostgreSQL connected');

    await connectRedis();
    logger.info('Redis connected');

    const server = http.createServer(app);

    // Attach WebSocket server to the same HTTP server
    initWebSocketServer(server);

    server.listen(PORT, () => {
      logger.info(`Chat server running on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down gracefully...');
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.error('Startup failure', err);
    process.exit(1);
  }
}

bootstrap();
