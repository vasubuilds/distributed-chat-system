const { getPublisher, getSubscriber } = require('../config/redis');
const connectionManager = require('./connectionManager');
const logger = require('../utils/logger');

const CHANNEL_PREFIX = 'chat:room:';

/**
 * PubSubBridge
 *
 * Enables fan-out across multiple server instances.
 *
 * Flow (multi-instance):
 *   Instance A receives WS message from user
 *   → publishes to Redis channel "chat:room:<roomId>"
 *   → ALL instances (including A) receive via subscription
 *   → each instance broadcasts to its local room connections
 *
 * This decouples delivery from the originating instance.
 */
class PubSubBridge {
  constructor() {
    this.subscribedRooms = new Set();
  }

  async subscribeRoom(roomId) {
    if (this.subscribedRooms.has(roomId)) return;
    const channel = `${CHANNEL_PREFIX}${roomId}`;
    await getSubscriber().subscribe(channel);
    this.subscribedRooms.add(roomId);
    logger.debug({ roomId }, 'Subscribed to room channel');
  }

  async unsubscribeRoom(roomId) {
    const channel = `${CHANNEL_PREFIX}${roomId}`;
    await getSubscriber().unsubscribe(channel);
    this.subscribedRooms.delete(roomId);
  }

  async publish(roomId, payload) {
    const channel = `${CHANNEL_PREFIX}${roomId}`;
    await getPublisher().publish(channel, JSON.stringify(payload));
  }

  /**
   * Listen for inbound messages from Redis and fan them out locally.
   * Called once at server startup.
   */
  start() {
    getSubscriber().on('message', (channel, rawMessage) => {
      if (!channel.startsWith(CHANNEL_PREFIX)) return;

      const roomId = channel.slice(CHANNEL_PREFIX.length);
      let payload;
      try {
        payload = JSON.parse(rawMessage);
      } catch {
        logger.warn({ channel }, 'Malformed pub/sub message');
        return;
      }

      // Fan out to all local connections in this room
      connectionManager.broadcastToRoom(roomId, payload);
    });
  }
}

module.exports = new PubSubBridge();
