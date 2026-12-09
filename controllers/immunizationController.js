const pool = require('../config/database');

const ensureChildOwned = async (client, anakId, userId) => {
  const r = await client.query('SELECT id FROM status_anak WHERE id = $1 AND user_id = $2', [anakId, userId]);
  return r.rowCount > 0;
};

// List master vaksin
const getVaccines = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vaccines WHERE aktif = TRUE ORDER BY urutan ASC, id ASC');
    res.json({ message: 'Master vaksin berhasil diambil', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil master vaksin' });
  }
};

// Ambil status imunisasi per anak; generate baris 'belum' untuk vaksin yang belum ada
const getChildImmunizations = async (req, res) => {
  const userId = req.user.userId;
  const { anak_id } = req.params;
  try {
    const owned = await pool.query('SELECT id, tanggal_lahir FROM status_anak WHERE id = $1 AND user_id = $2', [anak_id, userId]);
    if (owned.rowCount === 0) return res.status(404).json({ message: 'Data anak tidak ditemukan' });

    const birth = owned.rows[0].tanggal_lahir;
    const vaccines = await pool.query('SELECT * FROM vaccines WHERE aktif = TRUE ORDER BY urutan ASC, id ASC');
    // Insert missing rows
    for (const v of vaccines.rows) {
      const targetDate = birth ? new Date(new Date(birth).getTime()) : null;
      if (targetDate) {
        targetDate.setMonth(targetDate.getMonth() + (v.usia_bulan || 0));
      }
      await pool.query(
        `INSERT INTO child_immunizations (anak_id, vaccine_id, status, tanggal_target)
         VALUES ($1,$2,'belum',$3)
         ON CONFLICT (anak_id, vaccine_id) DO NOTHING`,
        [anak_id, v.id, targetDate ? targetDate.toISOString().slice(0, 10) : null]
      );
    }

    const result = await pool.query(
      `SELECT ci.*, v.nama AS nama_vaksin, v.code, v.dosis_ke, v.usia_bulan, v.urutan
       FROM child_immunizations ci
       JOIN vaccines v ON v.id = ci.vaccine_id
       WHERE ci.anak_id = $1
       ORDER BY v.urutan ASC, v.id ASC`,
      [anak_id]
    );
    res.json({ message: 'Status imunisasi anak berhasil diambil', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil status imunisasi' });
  }
};

const updateImmunization = async (req, res) => {
  const userId = req.user.userId;
  const { id } = req.params;
  const { status, tanggal_pemberian, tempat, petugas, batch, catatan } = req.body || {};
  try {
    // ownership via child
    const check = await pool.query(
      `SELECT ci.id FROM child_immunizations ci
       JOIN status_anak s ON s.id = ci.anak_id
       WHERE ci.id = $1 AND s.user_id = $2`,
      [id, userId]
    );
    if (check.rowCount === 0) return res.status(404).json({ message: 'Data imunisasi tidak ditemukan' });

    const result = await pool.query(
      `UPDATE child_immunizations
       SET status = COALESCE($1, status),
           tanggal_pemberian = COALESCE($2, tanggal_pemberian),
           tempat = COALESCE($3, tempat),
           petugas = COALESCE($4, petugas),
           batch = COALESCE($5, batch),
           catatan = COALESCE($6, catatan),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [status || null, tanggal_pemberian || null, tempat || null, petugas || null, batch || null, catatan || null, id]
    );
    // Auto mark terlambat? If status belum and target < today, set terlambat on read maybe. Keep simple.
    res.json({ message: 'Status imunisasi berhasil diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui imunisasi' });
  }
};

// Catat pemberian imunisasi langsung (by anak+vaccine)
const recordImmunization = async (req, res) => {
  const userId = req.user.userId;
  const { anak_id, vaccine_id, status, tanggal_pemberian, tempat, petugas, batch, catatan } = req.body || {};
  if (!anak_id || !vaccine_id) return res.status(400).json({ message: 'anak_id dan vaccine_id wajib diisi' });
  try {
    const owned = await pool.query('SELECT id, tanggal_lahir FROM status_anak WHERE id = $1 AND user_id = $2', [anak_id, userId]);
    if (owned.rowCount === 0) return res.status(404).json({ message: 'Data anak tidak ditemukan' });
    const birth = owned.rows[0].tanggal_lahir;
    let targetDate = null;
    const v = await pool.query('SELECT usia_bulan FROM vaccines WHERE id = $1', [vaccine_id]);
    if (v.rowCount && birth) {
      const d = new Date(birth);
      d.setMonth(d.getMonth() + (v.rows[0].usia_bulan || 0));
      targetDate = d.toISOString().slice(0, 10);
    }
    const result = await pool.query(
      `INSERT INTO child_immunizations (anak_id, vaccine_id, status, tanggal_target, tanggal_pemberian, tempat, petugas, batch, catatan)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (anak_id, vaccine_id) DO UPDATE SET
         status = EXCLUDED.status,
         tanggal_pemberian = COALESCE(EXCLUDED.tanggal_pemberian, child_immunizations.tanggal_pemberian),
         tempat = COALESCE(EXCLUDED.tempat, child_immunizations.tempat),
         petugas = COALESCE(EXCLUDED.petugas, child_immunizations.petugas),
         batch = COALESCE(EXCLUDED.batch, child_immunizations.batch),
         catatan = COALESCE(EXCLUDED.catatan, child_immunizations.catatan),
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [anak_id, vaccine_id, status || 'sudah', targetDate, tanggal_pemberian || null, tempat || null, petugas || null, batch || null, catatan || null]
    );
    res.status(201).json({ message: 'Imunisasi berhasil dicatat', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mencatat imunisasi' });
  }
};

// Daftar anak terlambat imunisasi (target < today dan status belum/terjadwal)
const getOverdueImmunizations = async (req, res) => {
  const userId = req.user.userId;
  const role = req.user.role || 'kader';
  try {
    // kader: own data; admin_puskesmas: all in puskesmas (approx by user_id group) - keep user filter for now
    const result = await pool.query(
      `SELECT ci.*, v.nama AS nama_vaksin, v.code, v.usia_bulan, s.nama AS nama_anak, s.user_id
       FROM child_immunizations ci
       JOIN vaccines v ON v.id = ci.vaccine_id
       JOIN status_anak s ON s.id = ci.anak_id
       WHERE s.user_id = $1
         AND ci.tanggal_target IS NOT NULL
         AND ci.tanggal_target < CURRENT_DATE
         AND ci.status IN ('belum','terjadwal')
       ORDER BY ci.tanggal_target ASC`,
      [userId]
    );
    res.json({ message: 'Daftar imunisasi terlambat', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar terlambat' });
  }
};

// Ringkasan cakupan per posyandu/periode
const getImmunizationSummary = async (req, res) => {
  const userId = req.user.userId;
  try {
    const result = await pool.query(
      `SELECT ci.status, COUNT(*)::int AS jumlah
       FROM child_immunizations ci
       JOIN status_anak s ON s.id = ci.anak_id
       WHERE s.user_id = $1
       GROUP BY ci.status`,
      [userId]
    );
    res.json({ message: 'Ringkasan imunisasi', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil ringkasan' });
  }
};

module.exports = {
  getVaccines,
  getChildImmunizations,
  updateImmunization,
  recordImmunization,
  getOverdueImmunizations,
  getImmunizationSummary,
};