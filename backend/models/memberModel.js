import pool from '../config/db.js';
import { AttendanceModel } from './attendanceModel.js';
import { getFollowUpSchema } from '../utils/followUpSchema.js';

export const MemberModel = {
  async getAllWithPresence(serviceId) {
    const [rows] = await pool.query(
      `SELECT 
        m.id,
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, 'N/A') AS course,
        COALESCE(m.level, 'N/A') AS level,
        COALESCE(m.address, 'N/A') AS address,
        m.is_first_timer,
        CASE WHEN a.id IS NOT NULL THEN 1 ELSE 0 END AS is_present,
        a.checked_in_at
       FROM members m
       LEFT JOIN attendance a ON m.id = a.member_id AND a.service_id = ?
       ORDER BY m.full_name ASC`,
      [Number(serviceId) || 0]
    );
    return rows;
  },

  async findMembersWithEmails() {
    const [rows] = await pool.query(
      `SELECT id, COALESCE(full_name, '') AS full_name, TRIM(gmail) AS email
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

        const followUpSchema = await getFollowUpSchema(conn);
        if (followUpSchema.exists) {
          if (followUpSchema.hasServiceId) {
            await conn.query(
              'INSERT INTO follow_up_notes (member_id, service_id, status) VALUES (?, ?, ?)',
              [memberId, service_id, 'pending']
            );
          } else {
            await conn.query(
              `INSERT INTO follow_up_notes (member_id, status)
               VALUES (?, ?)
               ON DUPLICATE KEY UPDATE status = status`,
              [memberId, 'pending']
            );
          }
        }
      }

      const { graduated } = await AttendanceModel.markPresent(service_id, memberId, conn);

      await conn.commit();
      return {
        member_id: memberId,
        alreadyExisted: existing.length > 0,
        graduated: Boolean(graduated),
      };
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
