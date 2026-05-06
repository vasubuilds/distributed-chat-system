const { v4: uuidv4 } = require('uuid');
const { getPool } = require('../config/database');

class MessageService {
  async save({ roomId, userId, username, content }) {
    const pool = getPool();
    const id = uuidv4();
    const result = await pool.query(
      `INSERT INTO messages (id, room_id, user_id, username, content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, room_id, user_id, username, content, created_at`,
      [id, roomId, userId, username, content]
    );
    return result.rows[0];
  }

  /**
   * Cursor-based pagination for chat history.
   * `before` = message ID to paginate backwards from (supports infinite scroll).
   */
  async getHistory(roomId, limit = 50, offset = 0, before = null) {
    const pool = getPool();
    limit = Math.min(limit, 100);

    let query, params;
    if (before) {
      query = `SELECT id, room_id, user_id, username, content, created_at
               FROM messages
               WHERE room_id = $1
                 AND created_at < (SELECT created_at FROM messages WHERE id = $2)
               ORDER BY created_at DESC
               LIMIT $3`;
      params = [roomId, before, limit];
    } else {
      query = `SELECT id, room_id, user_id, username, content, created_at
               FROM messages
               WHERE room_id = $1
               ORDER BY created_at DESC
               LIMIT $2 OFFSET $3`;
      params = [roomId, limit, offset];
    }

    const result = await pool.query(query, params);
    return result.rows.reverse(); // Return chronological order
  }
}

module.exports = new MessageService();
