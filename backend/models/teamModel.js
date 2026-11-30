import pool from '../config/db.js';

export const TeamModel = {
  async getServiceDashboard(serviceId) {
    const [firstTimers] = await pool.query(
      `SELECT m.*, COALESCE(f.status, 'pending') AS followup_status, f.notes, f.id AS followup_id
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       LEFT JOIN follow_up_notes f ON f.member_id = m.id AND f.service_id = a.service_id
       WHERE a.service_id = ? AND m.is_first_timer = TRUE`,
      [serviceId]
    );

    const [absentees] = await pool.query(
      `SELECT m.*
       FROM members m
       WHERE m.is_first_timer = FALSE
         AND m.id NOT IN (SELECT member_id FROM attendance WHERE service_id = ?)
       ORDER BY m.full_name ASC`,
      [serviceId]
    );

    const [[{ totalPresent }]] = await pool.query(
      'SELECT COUNT(*) AS totalPresent FROM attendance WHERE service_id = ?',
      [serviceId]
    );

    return { totalPresent, firstTimers, absentees };
  },

  async updateFollowUpStatus(memberId, serviceId, status) {
    const [existing] = await pool.query(
      'SELECT id FROM follow_up_notes WHERE member_id = ? AND service_id = ?',
      [memberId, serviceId]
    );

    if (existing.length > 0) {
      await pool.query('UPDATE follow_up_notes SET status = ? WHERE id = ?', [status, existing[0].id]);
    } else {
      await pool.query(
        'INSERT INTO follow_up_notes (member_id, service_id, status) VALUES (?, ?, ?)',
        [memberId, serviceId, status]
      );
    }
  },
};