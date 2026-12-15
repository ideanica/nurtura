const db = require('../config/database');

exports.findByUsername = async (username) => {
  const result = await db.query('SELECT * FROM admin WHERE LOWER(username) = LOWER($1)', [username]);
  return result.rows[0];
};

exports.createUser = async (username, hashedPassword, role = 'kader') => {
  await db.query(
    'INSERT INTO admin (username, password, role) VALUES ($1, $2, $3)',
    [username, hashedPassword, role]
  );
};

exports.findById = async (id) => {
  const result = await db.query(
    'SELECT id, username, role, puskesmas_id, posyandu_id, nama_lengkap FROM admin WHERE id = $1',
    [id]
  );
  return result.rows[0];
};