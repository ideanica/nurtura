const pool = require('../config/database');
const { addMonths } = require('../utils/date');
const { isDateOnly, parsePositiveInt } = require('../utils/validation');

const IMMUNIZATION_STATUSES = ['belum', 'terjadwal', 'sudah', 'terlambat'];

const normalizeStatus = (value) => {
  if (value == null || value === '') return null;
  const status = String(value).trim().toLowerCase();
  return IMMUNIZATION_STATUSES.includes(status) ? status : undefined;
};

const normalizeDate = (value) => {
  if (value == null || value === '') return null;
  const date = String(value).trim();
  return isDateOnly(date) ? date : undefined;
};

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

// Buat vaksin baru
const createVaccine = async (req, res) => {
  try {
    const { code, nama, dosis_ke, usia_bulan, urutan, aktif } = req.body || {};
    if (!nama || !String(nama).trim()) return res.status(400).json({ message: 'Nama vaksin wajib diisi' });
    if (!code || !String(code).trim()) return res.status(400).json({ message: 'Code vaksin wajib diisi' });
    const dosis = parsePositiveInt(dosis_ke);
    if (!dosis) return res.status(400).json({ message: 'Dosis ke harus angka positif' });
    const usia = usia_bulan === undefined || usia_bulan === '' ? 0 : Number(usia_bulan);
    if (Number.isNaN(usia) || usia < 0) return res.status(400).json({ message: 'Usia bulan harus angka >= 0' });
    const aktifVal = aktif === undefined ? true : Boolean(aktif);
    const result = await pool.query(
      'INSERT INTO vaccines (code, nama, dosis_ke, usia_bulan, urutan, aktif) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [String(code).trim(), String(nama).trim(), dosis, usia, urutan || 0, aktifVal]
    );
    res.status(201).json({ message: 'Vaksin berhasil dibuat', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal membuat vaksin' });
  }
};

// Perbarui vaksin berdasarkan ID
const updateVaccineById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID vaksin tidak valid' });
    const { code, nama, dosis_ke, usia_bulan, urutan, aktif } = req.body || {};
    if (nama !== undefined && !String(nama).trim()) return res.status(400).json({ message: 'Nama vaksin tidak boleh kosong' });
    if (code !== undefined && !String(code).trim()) return res.status(400).json({ message: 'Code vaksin tidak boleh kosong' });
    let dosisVal = null;
    if (dosis_ke !== undefined) {
      dosisVal = parsePositiveInt(dosis_ke);
      if (!dosisVal) return res.status(400).json({ message: 'Dosis ke harus angka positif' });
    }
    let usiaVal = null;
    if (usia_bulan !== undefined) {
      usiaVal = usia_bulan === '' || usia_bulan === null ? 0 : Number(usia_bulan);
      if (Number.isNaN(usiaVal) || usiaVal < 0) return res.status(400).json({ message: 'Usia bulan harus angka >= 0' });
    }
    const result = await pool.query(
      `UPDATE vaccines SET
         code = COALESCE($1, code),
         nama = COALESCE($2, nama),
         dosis_ke = COALESCE($3, dosis_ke),
         usia_bulan = COALESCE($4, usia_bulan),
         urutan = COALESCE($5, urutan),
         aktif = COALESCE($6, aktif),
         created_at = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING *`,
      [code ? String(code).trim() : null, nama ? String(nama).trim() : null, dosisVal, usiaVal, urutan ?? null, aktif !== undefined ? Boolean(aktif) : null, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: 'Vaksin tidak ditemukan' });
    res.json({ message: 'Vaksin berhasil diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui vaksin' });
  }
};

// Hapus vaksin berdasarkan ID
const deleteVaccineById = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'ID vaksin tidak valid' });
    const result = await pool.query('DELETE FROM vaccines WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Vaksin tidak ditemukan' });
    res.json({ message: 'Vaksin berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus vaksin' });
  }
};

// Ambil status imunisasi per anak; generate baris 'belum' untuk vaksin yang belum ada
const getChildImmunizations = async (req, res) => {
  const userId = req.user.userId;
  const anakId = parsePositiveInt(req.params.anak_id);
  if (!anakId) return res.status(400).json({ message: 'ID anak tidak valid' });
  try {
    const owned = await pool.query('SELECT id, tanggal_lahir FROM status_anak WHERE id = $1 AND user_id = $2', [anakId, userId]);
    if (owned.rowCount === 0) return res.status(404).json({ message: 'Data anak tidak ditemukan' });

    const birth = owned.rows[0].tanggal_lahir;
    const vaccines = await pool.query('SELECT * FROM vaccines WHERE aktif = TRUE ORDER BY urutan ASC, id ASC');
    // Insert missing rows
    for (const v of vaccines.rows) {
      const targetDate = birth ? addMonths(birth, v.usia_bulan || 0) : null;
      await pool.query(
        `INSERT INTO child_immunizations (anak_id, vaccine_id, status, tanggal_target)
         VALUES ($1,$2,'belum',$3)
         ON CONFLICT (anak_id, vaccine_id) DO NOTHING`,
        [anakId, v.id, targetDate]
      );
    }

    const result = await pool.query(
      `SELECT ci.*, v.nama AS nama_vaksin, v.code, v.dosis_ke, v.usia_bulan, v.urutan
       FROM child_immunizations ci
       JOIN vaccines v ON v.id = ci.vaccine_id
       WHERE ci.anak_id = $1
       ORDER BY v.urutan ASC, v.id ASC`,
      [anakId]
    );
    res.json({ message: 'Status imunisasi anak berhasil diambil', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil status imunisasi' });
  }
};

const updateImmunization = async (req, res) => {
  const userId = req.user.userId;
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID imunisasi tidak valid' });
  const body = req.body || {};
  const status = normalizeStatus(body.status);
  const tanggalPemberian = normalizeDate(body.tanggal_pemberian);
  if (status === undefined) {
    return res.status(400).json({ message: 'Status imunisasi tidak valid' });
  }
  if (tanggalPemberian === undefined) {
    return res.status(400).json({ message: 'Tanggal pemberian harus tanggal YYYY-MM-DD yang valid' });
  }
  const { tempat, petugas, batch, catatan } = body;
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
      [status, tanggalPemberian, tempat || null, petugas || null, batch || null, catatan || null, id]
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
  const body = req.body || {};
  const anakId = parsePositiveInt(body.anak_id);
  const vaccineId = parsePositiveInt(body.vaccine_id);
  if (!anakId || !vaccineId) return res.status(400).json({ message: 'anak_id dan vaccine_id wajib diisi dengan ID yang valid' });

  const status = normalizeStatus(body.status);
  const tanggalPemberian = normalizeDate(body.tanggal_pemberian);
  if (status === undefined) {
    return res.status(400).json({ message: 'Status imunisasi tidak valid' });
  }
  if (tanggalPemberian === undefined) {
    return res.status(400).json({ message: 'Tanggal pemberian harus tanggal YYYY-MM-DD yang valid' });
  }

  const { tempat, petugas, batch, catatan } = body;
  try {
    const owned = await pool.query('SELECT id, tanggal_lahir FROM status_anak WHERE id = $1 AND user_id = $2', [anakId, userId]);
    if (owned.rowCount === 0) return res.status(404).json({ message: 'Data anak tidak ditemukan' });
    const birth = owned.rows[0].tanggal_lahir;
    let targetDate = null;
    const v = await pool.query('SELECT usia_bulan FROM vaccines WHERE id = $1 AND aktif = TRUE', [vaccineId]);
    if (v.rowCount === 0) return res.status(404).json({ message: 'Vaksin tidak ditemukan' });
    if (birth) {
      targetDate = addMonths(birth, v.rows[0].usia_bulan || 0);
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
      [anakId, vaccineId, status || 'sudah', targetDate, tanggalPemberian, tempat || null, petugas || null, batch || null, catatan || null]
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
  try {
    // Hitung target dari tanggal lahir + usia vaksin. Baris child_immunizations
    // mungkin belum pernah dibuat, jadi daftar tidak boleh bergantung pada baris itu.
    const result = await pool.query(
      `SELECT
         ci.id,
         s.id AS anak_id,
         s.user_id,
         s.nama AS nama_anak,
         v.id AS vaccine_id,
         v.nama AS nama_vaksin,
         v.code,
         v.dosis_ke,
         v.usia_bulan,
         v.urutan,
         (s.tanggal_lahir + make_interval(months => v.usia_bulan))::date AS tanggal_target,
         COALESCE(ci.status, 'belum') AS status,
         ci.tanggal_pemberian,
         ci.tempat,
         ci.petugas,
         ci.batch,
         ci.catatan
       FROM status_anak s
       CROSS JOIN vaccines v
       LEFT JOIN child_immunizations ci
         ON ci.anak_id = s.id AND ci.vaccine_id = v.id
       WHERE s.user_id = $1
         AND v.aktif = TRUE
         AND s.tanggal_lahir IS NOT NULL
         AND (s.tanggal_lahir + make_interval(months => v.usia_bulan))::date < CURRENT_DATE
         AND COALESCE(ci.status, 'belum') IN ('belum','terjadwal')
       ORDER BY tanggal_target ASC, s.nama ASC, v.urutan ASC`,
      [userId]
    );
    res.json({ message: 'Daftar imunisasi terlambat', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar terlambat' });
  }
};

// Ringkasan cakupan per klinik_anak/periode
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
  createVaccine,
  updateVaccineById,
  deleteVaccineById,
  getChildImmunizations,
  updateImmunization,
  recordImmunization,
  getOverdueImmunizations,
  getImmunizationSummary,
};