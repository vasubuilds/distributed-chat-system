const { v4: uuidv4 } = require('uuid');
const { getPool } = require('../config/database');

class RoomService {
  async createRoom(name, createdBy, isPrivate = false) {
    const pool = getPool();
    const id = uuidv4();
    const result = await pool.query(
      `INSERT INTO rooms (id, name, created_by, is_private)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, name, createdBy, isPrivate]
    );
    return result.rows[0];
  }

  async getRoom(roomId) {
    const pool = getPool();
    const result = await pool.query('SELECT * FROM rooms WHERE id = $1', [roomId]);
    return result.rows[0] || null;
  }

  async listPublicRooms(limit = 20, offset = 0) {
    const pool = getPool();
    const result = await pool.query(
      `SELECT r.*, COUNT(m.id) AS message_count
       FROM rooms r
       LEFT JOIN messages m ON m.room_id = r.id
       WHERE r.is_private = FALSE
       GROUP BY r.id
       ORDER BY r.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }
}

module.exports = new RoomService();
