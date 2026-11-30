import pool from '../config/db.js';

export const ServiceModel = {
  async findOrCreateToday() {
    const today = new Date().toISOString().split('T')[0];
    let [rows] = await pool.query('SELECT * FROM services WHERE service_date = ?', [today]);

    if (rows.length === 0) {
      const [result] = await pool.query(
        'INSERT INTO services (title, service_date, status) VALUES (?, ?, ?)',
        [`Fellowship Service (${today})`, today, 'open']
      );
      [rows] = await pool.query('SELECT * FROM services WHERE id = ?', [result.insertId]);
    }
    return rows[0];
  },

  async findAllWithCounts() {
    const [rows] = await pool.query(
      `SELECT 
        s.id,
        s.title,
        DATE_FORMAT(s.service_date, '%Y-%m-%d') AS service_date,
        s.status,
        COUNT(a.id) AS attendance_count
       FROM services s
       LEFT JOIN attendance a ON s.id = a.service_id
       GROUP BY s.id
       ORDER BY s.service_date DESC`
    );
    return rows;
  },

  async findById(id) {
    const [[service]] = await pool.query(
      "SELECT id, title, DATE_FORMAT(service_date, '%Y-%m-%d') AS service_date FROM services WHERE id = ?",
      [id]
    );
    return service;
  },
};