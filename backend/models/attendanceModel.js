import pool from '../config/db.js';

export const AttendanceModel = {
  async markPresent(serviceId, memberId) {
    await pool.query(
      'INSERT IGNORE INTO attendance (service_id, member_id) VALUES (?, ?)',
      [serviceId, memberId]
    );
  },

  async checkIn({ service_id, member_id }) {
    await this.markPresent(service_id, member_id);
    return {
      service_id,
      member_id,
      status: 'present',
    };
  },

  async getExportRows(serviceId) {
    const [rows] = await pool.query(
      `SELECT 
        m.full_name,
        m.phone,
        COALESCE(m.gmail, '') AS gmail,
        m.course,
        m.level,
        m.address,
        CASE WHEN m.is_first_timer = 1 THEN 'First-Timer' ELSE 'Member' END AS category,
        DATE_FORMAT(a.checked_in_at, '%h:%i %p') AS check_in_time
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       WHERE a.service_id = ?
       ORDER BY a.checked_in_at ASC`,
      [serviceId]
    );
    return rows;
  },
};