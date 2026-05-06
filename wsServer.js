const { getPublisher } = require('../config/redis');

const PRESENCE_PREFIX = 'presence:';
const PRESENCE_TTL = 90; // seconds — refreshed by heartbeat pings

/**
 * Presence is stored in Redis hashes keyed by userId.
 * TTL auto-expires stale entries if a server crashes without cleanup.
 */
class PresenceService {
  async setOnline(userId, username) {
    const redis = getPublisher();
    await redis.hset(`${PRESENCE_PREFIX}${userId}`, { username, online: 'true' });
    await redis.expire(`${PRESENCE_PREFIX}${userId}`, PRESENCE_TTL);
  }

  async setOffline(userId) {
    const redis = getPublisher();
    await redis.del(`${PRESENCE_PREFIX}${userId}`);
  }

  async isOnline(userId) {
    const redis = getPublisher();
    const val = await redis.hget(`${PRESENCE_PREFIX}${userId}`, 'online');
    return val === 'true';
  }

  async getBulk(userIds) {
    if (!userIds.length) return [];
    const redis = getPublisher();
    const pipeline = redis.pipeline();
    for (const id of userIds) pipeline.hgetall(`${PRESENCE_PREFIX}${id}`);
    const results = await pipeline.exec();
    return userIds
      .map((id, i) => ({ userId: id, ...(results[i][1] || {}) }))
      .filter((u) => u.online === 'true');
  }

  async refresh(userId) {
    const redis = getPublisher();
    await redis.expire(`${PRESENCE_PREFIX}${userId}`, PRESENCE_TTL);
  }
}

module.exports = new PresenceService();
