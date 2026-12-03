import pool from '../config/db.js';
import { getFollowUpSchema } from '../utils/followUpSchema.js';

export const FollowUpModel = {
  async upsertNote({ member_id, service_id = null, status = 'pending', note = '' }) {
    const schema = await getFollowUpSchema();
    if (!schema.exists) {
      throw new Error('follow_up_notes table does not exist');
    }

    const noteCol = schema.noteColumn;
    const cleanStatus = status || 'pending';
    const cleanNote = note ?? '';

    if (schema.hasServiceId && service_id) {
      const [existing] = await pool.query(
        'SELECT id FROM follow_up_notes WHERE member_id = ? AND service_id = ? LIMIT 1',
        [member_id, service_id]
      );
      if (existing.length > 0) {
        if (noteCol) {
          await pool.query(
            `UPDATE follow_up_notes SET status = ?, ${noteCol} = ? WHERE id = ?`,
            [cleanStatus, cleanNote, existing[0].id]
          );
        } else {
          await pool.query('UPDATE follow_up_notes SET status = ? WHERE id = ?', [
            cleanStatus,
            existing[0].id,
          ]);
        }
      } else if (noteCol) {
        await pool.query(
          `INSERT INTO follow_up_notes (member_id, service_id, status, ${noteCol}) VALUES (?, ?, ?, ?)`,
          [member_id, service_id, cleanStatus, cleanNote]
        );
      } else {
        await pool.query(
          'INSERT INTO follow_up_notes (member_id, service_id, status) VALUES (?, ?, ?)',
          [member_id, service_id, cleanStatus]
        );
      }

      const [[row]] = await pool.query(
        'SELECT * FROM follow_up_notes WHERE member_id = ? AND service_id = ? LIMIT 1',
        [member_id, service_id]
      );
      return row;
    }

    const [existing] = await pool.query(
      'SELECT id FROM follow_up_notes WHERE member_id = ? LIMIT 1',
      [member_id]
    );
    if (existing.length > 0) {
      if (noteCol) {
        await pool.query(
          `UPDATE follow_up_notes SET status = ?, ${noteCol} = ? WHERE id = ?`,
          [cleanStatus, cleanNote, existing[0].id]
        );
      } else {
        await pool.query('UPDATE follow_up_notes SET status = ? WHERE id = ?', [
          cleanStatus,
          existing[0].id,
        ]);
      }
    } else if (noteCol) {
      await pool.query(
        `INSERT INTO follow_up_notes (member_id, status, ${noteCol}) VALUES (?, ?, ?)`,
        [member_id, cleanStatus, cleanNote]
      );
    } else {
      await pool.query(
        'INSERT INTO follow_up_notes (member_id, status) VALUES (?, ?)',
        [member_id, cleanStatus]
      );
    }

    const [[row]] = await pool.query(
      'SELECT * FROM follow_up_notes WHERE member_id = ? LIMIT 1',
      [member_id]
    );
    return row;
  },
};
