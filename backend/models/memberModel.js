import pool from '../config/db.js';

export const MemberModel = {
  async getAllWithPresence(serviceId) {
    const [rows] = await pool.query(
      `SELECT 
        m.*,
        CASE WHEN a.id IS NOT NULL THEN 1 ELSE 0 END AS is_present,
        a.checked_in_at
       FROM members m
       LEFT JOIN attendance a ON m.id = a.member_id AND a.service_id = ?
       ORDER BY m.full_name ASC`,
      [serviceId || 0]
    );
    return rows;
  },

  async findMembersWithEmails() {
    const [rows] = await pool.query(
      `SELECT id, full_name, TRIM(gmail) AS email
       FROM members
       WHERE gmail IS NOT NULL AND TRIM(gmail) <> ''
       ORDER BY full_name ASC`
    );
    return rows;
  },

  async registerNewcomerAndCheckIn({ full_name, phone, gmail, course, level, address, service_id }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const cleanPhone = phone?.trim() || null;
      const cleanGmail = gmail?.trim() || null;

      const [existing] = await conn.query(
        `SELECT id FROM members
         WHERE (? IS NOT NULL AND phone = ?)
            OR (? IS NOT NULL AND gmail = ?)
         LIMIT 1`,
        [cleanPhone, cleanPhone, cleanGmail, cleanGmail]
      );

      let memberId;
      if (existing.length > 0) {
        memberId = existing[0].id;
      } else {
        const [insertRes] = await conn.query(
          `INSERT INTO members (full_name, phone, gmail, course, level, address, is_first_timer)
           VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
          [
            full_name.trim(),
            cleanPhone,
            cleanGmail,
            course?.trim() || null,
            level?.trim() || null,
            address?.trim() || null,
          ]
        );
        memberId = insertRes.insertId;

        await conn.query(
          'INSERT INTO follow_up_notes (member_id, service_id, status) VALUES (?, ?, ?)',
          [memberId, service_id, 'pending']
        );
      }

      await conn.query(
        'INSERT IGNORE INTO attendance (service_id, member_id) VALUES (?, ?)',
        [service_id, member_id]
      );

      await conn.commit();
      return { member_id: memberId, alreadyExisted: existing.length > 0 };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async bulkUpsert(membersList) {
    let imported = 0;
    let skipped = 0;

    for (const m of membersList) {
      const [result] = await pool.query(
        `INSERT INTO members (full_name, phone, gmail, course, level, address, is_first_timer)
         VALUES (?, ?, ?, ?, ?, ?, FALSE)
         ON DUPLICATE KEY UPDATE
           gmail = COALESCE(NULLIF(VALUES(gmail), ''), gmail),
           course = COALESCE(NULLIF(VALUES(course), ''), course),
           level = COALESCE(NULLIF(VALUES(level), ''), level),
           address = COALESCE(NULLIF(VALUES(address), ''), address)`,
        [
          m.full_name?.trim(),
          m.phone?.trim() || null,
          m.gmail?.trim() || null,
          m.course?.trim() || null,
          m.level?.trim() || null,
          m.address?.trim() || null,
        ]
      );
      if (result.affectedRows > 0) imported++;
      else skipped++;
    }
    return { imported, skipped };
  },
};