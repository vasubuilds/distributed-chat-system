const Redis = require('ioredis');
const logger = require('../utils/logger');

// Two separate clients: one for commands, one for subscriptions.
// ioredis blocks a connection when in subscribe mode, so we need both.
let publisher;
let subscriber;

async function connectRedis() {
  const opts = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    retryStrategy: (times) => Math.min(times * 100, 3000),
    lazyConnect: true,
  };

  publisher = new Redis(opts);
  subscriber = new Redis(opts);

  publisher.on('error', (err) => logger.error('Redis publisher error', err));
  subscriber.on('error', (err) => logger.error('Redis subscriber error', err));

  await publisher.connect();
  await subscriber.connect();

  logger.info('Redis pub/sub clients ready');
}

const getPublisher = () => publisher;
const getSubscriber = () => subscriber;

module.exports = { connectRedis, getPublisher, getSubscriber };
