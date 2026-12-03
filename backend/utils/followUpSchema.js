import pool from '../config/db.js';

let cachedSchema = null;

/**
 * Inspects follow_up_notes columns once so queries work whether the table
 * has (service_id, notes) or (note) without service_id.
 */
export async function getFollowUpSchema(conn = pool) {
  if (cachedSchema) return cachedSchema;

  try {
    const [rows] = await conn.query(
      `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'follow_up_notes'`
    );
    const cols = new Set(rows.map((r) => String(r.COLUMN_NAME).toLowerCase()));
    cachedSchema = {
      exists: cols.size > 0,
      hasServiceId: cols.has('service_id'),
      noteColumn: cols.has('notes') ? 'notes' : cols.has('note') ? 'note' : null,
      hasUpdatedAt: cols.has('updated_at'),
    };
  } catch {
    cachedSchema = {
      exists: false,
      hasServiceId: false,
      noteColumn: null,
      hasUpdatedAt: false,
    };
  }

  return cachedSchema;
}
