import pool from '../config/db.js';

const GRADUATION_THRESHOLD = 3;

export const AttendanceModel = {
  async markPresent(serviceId, memberId, conn = pool) {
    // Check first so duplicate check-ins remain idempotent even if no UNIQUE key exists
    const [existing] = await conn.query(
      'SELECT id FROM attendance WHERE service_id = ? AND member_id = ? LIMIT 1',
      [serviceId, memberId]
    );
    if (existing.length > 0) {
      return { id: existing[0].id, alreadyPresent: true, graduated: false };
    }

    const [result] = await conn.query(
      'INSERT IGNORE INTO attendance (service_id, member_id) VALUES (?, ?)',
      [serviceId, memberId]
    );

    const [[countRow]] = await conn.query(
      'SELECT COUNT(*) AS total FROM attendance WHERE member_id = ?',
      [memberId]
    );

    let graduated = false;
    if (Number(countRow?.total) >= GRADUATION_THRESHOLD) {
      const [gradResult] = await conn.query(
        'UPDATE members SET is_first_timer = FALSE WHERE id = ? AND is_first_timer = TRUE',
        [memberId]
      );
      graduated = gradResult.affectedRows > 0;
    }

    return { id: result.insertId, alreadyPresent: false, graduated };
  },

  async checkIn({ service_id, member_id }) {
    const { graduated } = await this.markPresent(service_id, member_id);
    return {
      service_id: Number(service_id),
      member_id: Number(member_id),
      status: 'present',
      graduated: Boolean(graduated),
    };
  },

  async removeCheckIn({ service_id, member_id }) {
    const [result] = await pool.query(
      'DELETE FROM attendance WHERE service_id = ? AND member_id = ?',
      [service_id, member_id]
    );
    return { deleted: result.affectedRows > 0 };
  },

  async getByService(serviceId) {
    const [rows] = await pool.query(
      `SELECT
        a.id,
        a.service_id,
        a.member_id,
        a.checked_in_at,
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, 'N/A') AS course,
        COALESCE(m.level, 'N/A') AS level,
        COALESCE(m.address, 'N/A') AS address,
        m.is_first_timer
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       WHERE a.service_id = ?
       ORDER BY a.checked_in_at ASC, m.full_name ASC`,
      [serviceId]
    );
    return rows;
  },

  async getAbsenteeReport(limit = 4) {
    const safeLimit = Math.max(1, Math.min(Number(limit) || 4, 20));
    const [recentServices] = await pool.query(
      `SELECT id FROM services ORDER BY service_date DESC, id DESC LIMIT ?`,
      [safeLimit]
    );

    if (recentServices.length === 0) {
      return [];
    }

    const serviceIds = recentServices.map((s) => s.id);
    const placeholders = serviceIds.map(() => '?').join(',');
    const latestServiceId = serviceIds[0];

    const [rows] = await pool.query(
      `SELECT
        m.id,
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, 'N/A') AS course,
        COALESCE(m.level, 'N/A') AS level,
        COALESCE(m.address, 'N/A') AS address,
        (SELECT COUNT(*) FROM attendance a_all WHERE a_all.member_id = m.id) AS total_attendances,
        (SELECT COUNT(*)
         FROM attendance a_rec
         WHERE a_rec.member_id = m.id
           AND a_rec.service_id IN (${placeholders})) AS recent_attended_count
       FROM members m
       WHERE m.is_first_timer = FALSE
         AND m.id NOT IN (SELECT member_id FROM attendance WHERE service_id = ?)
       ORDER BY recent_attended_count ASC, m.full_name ASC`,
      [...serviceIds, latestServiceId]
    );

    return rows.map((r) => ({
      ...r,
      total_attendances: Number(r.total_attendances) || 0,
      recent_attended_count: Number(r.recent_attended_count) || 0,
    }));
  },

  async getExportRows(serviceId) {
    const [rows] = await pool.query(
      `SELECT 
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, '') AS course,
        COALESCE(m.level, '') AS level,
        COALESCE(m.address, '') AS address,
        CASE WHEN m.is_first_timer = 1 THEN 'First-Timer' ELSE 'Member' END AS category,
        COALESCE(DATE_FORMAT(a.checked_in_at, '%h:%i %p'), '') AS check_in_time
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       WHERE a.service_id = ?
       ORDER BY a.checked_in_at ASC`,
      [serviceId]
    );
    return rows;
  },
};
