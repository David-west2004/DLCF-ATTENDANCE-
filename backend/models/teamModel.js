import pool from '../config/db.js';
import { getFollowUpSchema } from '../utils/followUpSchema.js';

export const TeamModel = {
  async getServiceDashboard(serviceId) {
    const numericServiceId = Number(serviceId);
    const followUpSchema = await getFollowUpSchema();

    const followUpJoin = !followUpSchema.exists
      ? ''
      : followUpSchema.hasServiceId
      ? 'LEFT JOIN follow_up_notes f ON f.member_id = m.id AND f.service_id = a.service_id'
      : 'LEFT JOIN follow_up_notes f ON f.member_id = m.id';

    const followUpFields = followUpSchema.exists
      ? `COALESCE(MAX(f.status), 'pending') AS followup_status,
         MAX(${followUpSchema.noteColumn ? `COALESCE(f.${followUpSchema.noteColumn}, '')` : "''"}) AS notes,
         MAX(f.id) AS followup_id,`
      : `'pending' AS followup_status,
         '' AS notes,
         NULL AS followup_id,`;

    // 1. First-timers who attended the selected service + their total attendance count
    const [firstTimers] = await pool.query(
      `SELECT 
        m.id,
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, 'N/A') AS course,
        COALESCE(m.level, 'N/A') AS level,
        COALESCE(m.address, 'N/A') AS address,
        m.is_first_timer,
        ${followUpFields}
        (SELECT COUNT(*) FROM attendance a2 WHERE a2.member_id = m.id) AS total_attendances
       FROM attendance a
       JOIN members m ON a.member_id = m.id
       ${followUpJoin}
       WHERE a.service_id = ? AND m.is_first_timer = TRUE
       GROUP BY m.id, m.full_name, m.phone, m.gmail, m.course, m.level, m.address, m.is_first_timer
       ORDER BY m.full_name ASC`,
      [numericServiceId]
    );

    // 2. Get up to the 3 most recent services up to and including the selected service
    const [[selectedService]] = await pool.query(
      'SELECT id, service_date FROM services WHERE id = ?',
      [numericServiceId]
    );

    let recentServiceIds = [numericServiceId];
    if (selectedService) {
      const [recentServices] = await pool.query(
        `SELECT id FROM services
         WHERE service_date <= ?
         ORDER BY service_date DESC, id DESC
         LIMIT 3`,
        [selectedService.service_date]
      );
      if (recentServices.length > 0) {
        recentServiceIds = recentServices.map((s) => s.id);
      }
    }

    const placeholders = recentServiceIds.map(() => '?').join(',');

    // 3. Regular members who missed the selected service, with total count & frequent absentee flag
    const [absentees] = await pool.query(
      `SELECT 
        m.id,
        COALESCE(m.full_name, '') AS full_name,
        COALESCE(m.phone, '') AS phone,
        COALESCE(m.gmail, '') AS gmail,
        COALESCE(m.course, 'N/A') AS course,
        COALESCE(m.level, 'N/A') AS level,
        COALESCE(m.address, 'N/A') AS address,
        m.is_first_timer,
        (SELECT COUNT(*) FROM attendance a_all WHERE a_all.member_id = m.id) AS total_attendances,
        (SELECT DATE_FORMAT(MAX(s_last.service_date), '%Y-%m-%d')
         FROM attendance a_last
         JOIN services s_last ON s_last.id = a_last.service_id
         WHERE a_last.member_id = m.id) AS last_attended_date,
        (SELECT COUNT(*)
         FROM attendance a_rec
         WHERE a_rec.member_id = m.id
           AND a_rec.service_id IN (${placeholders})) AS recent_attended_count
       FROM members m
       WHERE m.is_first_timer = FALSE
         AND m.id NOT IN (SELECT member_id FROM attendance WHERE service_id = ?)
       ORDER BY recent_attended_count ASC, total_attendances DESC, m.full_name ASC`,
      [...recentServiceIds, numericServiceId]
    );

    const formattedFirstTimers = (firstTimers || []).map((ft) => ({
      ...ft,
      followup_status: ft.followup_status || 'pending',
      notes: ft.notes ?? '',
      total_attendances: Number(ft.total_attendances) || 0,
    }));

    const formattedAbsentees = (absentees || []).map((ab) => {
      const recentCount = Number(ab.recent_attended_count) || 0;
      return {
        ...ab,
        total_attendances: Number(ab.total_attendances) || 0,
        recent_attended_count: recentCount,
        // Flag if they attended 0 or 1 of the last up-to-3 services (meaning they missed at least 2 recent services)
        is_frequent_absentee: recentServiceIds.length >= 2 && recentCount <= 1,
      };
    });

    const [[presentRow]] = await pool.query(
      'SELECT COUNT(*) AS totalPresent FROM attendance WHERE service_id = ?',
      [numericServiceId]
    );

    const totalPresent = Number(presentRow?.totalPresent) || 0;
    const frequentAbsenteeCount = formattedAbsentees.filter((a) => a.is_frequent_absentee).length;

    return {
      totalPresent,
      firstTimers: formattedFirstTimers,
      absentees: formattedAbsentees,
      frequentAbsenteeCount,
    };
  },

  async updateFollowUpStatus(memberId, serviceId, status) {
    const followUpSchema = await getFollowUpSchema();
    if (!followUpSchema.exists) {
      throw new Error('follow_up_notes table does not exist');
    }

    if (followUpSchema.hasServiceId) {
      const [existing] = await pool.query(
        'SELECT id FROM follow_up_notes WHERE member_id = ? AND service_id = ? LIMIT 1',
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
      return;
    }

    const [existing] = await pool.query(
      'SELECT id FROM follow_up_notes WHERE member_id = ? LIMIT 1',
      [memberId]
    );
    if (existing.length > 0) {
      await pool.query('UPDATE follow_up_notes SET status = ? WHERE id = ?', [status, existing[0].id]);
    } else {
      await pool.query(
        'INSERT INTO follow_up_notes (member_id, status) VALUES (?, ?)',
        [memberId, status]
      );
    }
  },
};
