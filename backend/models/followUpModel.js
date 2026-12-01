import pool from '../config/db.js';

export const FollowUpModel = {
  async upsertNote({ member_id, status = 'pending', note = '' }) {
    await pool.query(
      `INSERT INTO follow_up_notes (member_id, status, note)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = VALUES(status),
         note = VALUES(note),
         updated_at = CURRENT_TIMESTAMP`,
      [member_id, status, note]
    );

    const [[row]] = await pool.query(
      'SELECT * FROM follow_up_notes WHERE member_id = ?',
      [member_id]
    );
    return row;
  },
};