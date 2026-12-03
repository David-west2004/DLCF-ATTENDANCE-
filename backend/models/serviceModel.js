import pool from '../config/db.js';

export const ServiceModel = {
  async findOrCreateToday() {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await pool.query(
      "SELECT id, COALESCE(title, 'Sunday Service') AS title, DATE_FORMAT(service_date, '%Y-%m-%d') AS service_date, status FROM services WHERE service_date = ? LIMIT 1",
      [today]
    );

    if (rows.length > 0) {
      return rows[0];
    }

    const [result] = await pool.query(
      'INSERT INTO services (title, service_date, status) VALUES (?, ?, ?)',
      ['Sunday Service', today, 'open']
    );

    const [[created]] = await pool.query(
      "SELECT id, COALESCE(title, 'Sunday Service') AS title, DATE_FORMAT(service_date, '%Y-%m-%d') AS service_date, status FROM services WHERE id = ?",
      [result.insertId]
    );
    return created;
  },

  async createCustomService({ title, service_date }) {
    const cleanTitle = title.trim();
    const cleanDate = service_date || new Date().toISOString().split('T')[0];

    await pool.query(
      `INSERT INTO services (title, service_date, status)
       VALUES (?, ?, 'open')
       ON DUPLICATE KEY UPDATE title = VALUES(title), status = 'open'`,
      [cleanTitle, cleanDate]
    );

    const [[service]] = await pool.query(
      "SELECT id, COALESCE(title, 'Service') AS title, DATE_FORMAT(service_date, '%Y-%m-%d') AS service_date, status FROM services WHERE service_date = ? LIMIT 1",
      [cleanDate]
    );
    return service;
  },

  async findAllWithCounts() {
    const [rows] = await pool.query(
      `SELECT
        s.id,
        COALESCE(s.title, 'Service') AS title,
        DATE_FORMAT(s.service_date, '%Y-%m-%d') AS service_date,
        s.status,
        COUNT(a.id) AS attendance_count
       FROM services s
       LEFT JOIN attendance a ON s.id = a.service_id
       GROUP BY s.id, s.title, s.service_date, s.status
       ORDER BY s.service_date DESC, s.id DESC`
    );
    return rows.map((r) => ({
      ...r,
      attendance_count: Number(r.attendance_count) || 0,
    }));
  },
};
