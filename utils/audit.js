const pool = require('../config/database');

exports.logAudit = async (userId, action, entity, entityId = null, detail = null) => {
  try {
    await pool.query(
      `INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES ($1,$2,$3,$4,$5)`,
      [userId || null, action, entity, entityId, detail ? JSON.stringify(detail) : null]
    );
  } catch (err) {
    console.error('[AUDIT] gagal mencatat:', err.message);
  }
};