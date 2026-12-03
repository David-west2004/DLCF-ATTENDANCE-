import pool from '../config/db.js';

export const NewsletterModel = {
  async findAll() {
    const [rows] = await pool.query(
      `SELECT id, subject, body, recipient_count, sent_at
       FROM newsletters
       ORDER BY id DESC`
    );
    return rows;
  },

  async getRecipientEmails({ filterGroup = 'all', serviceId = null } = {}) {
    let sql = `
      SELECT
        LOWER(TRIM(m.gmail)) AS email,
        COALESCE(MIN(TRIM(m.full_name)), '') AS full_name
      FROM members m
    `;
    const params = [];

    if (filterGroup === 'first_timers' && serviceId) {
      sql += `
        JOIN attendance a ON a.member_id = m.id
        WHERE a.service_id = ? AND m.is_first_timer = TRUE
      `;
      params.push(Number(serviceId));
    } else if (filterGroup === 'absentees' && serviceId) {
      sql += `
        WHERE m.is_first_timer = FALSE
          AND m.id NOT IN (SELECT member_id FROM attendance WHERE service_id = ?)
      `;
      params.push(Number(serviceId));
    } else {
      sql += ' WHERE 1=1 ';
    }

    sql += `
      AND m.gmail IS NOT NULL
      AND TRIM(m.gmail) != ''
      AND INSTR(TRIM(m.gmail), '@') > 1
      AND INSTR(SUBSTRING_INDEX(TRIM(m.gmail), '@', -1), '.') > 0
      GROUP BY LOWER(TRIM(m.gmail))
      ORDER BY full_name ASC
    `;

    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async createLog({ subject, body, recipient_count }) {
    const count = Number(recipient_count) || 0;
    const [result] = await pool.query(
      'INSERT INTO newsletters (subject, body, recipient_count) VALUES (?, ?, ?)',
      [subject, body, count]
    );
    const [[row]] = await pool.query(
      'SELECT id, subject, body, recipient_count, sent_at FROM newsletters WHERE id = ?',
      [result.insertId]
    );
    return row || { id: result.insertId, subject, body, recipient_count: count };
  },

  async logNewsletter({ subject, body, recipientCount }) {
    return this.createLog({ subject, body, recipient_count: recipientCount });
  },
};
