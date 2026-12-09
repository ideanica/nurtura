const pool = require('../config/database');

const getSchedules = async (req, res) => {
  const userId = req.user.userId;
  const { from, to } = req.query;
  try {
    const params = [userId];
    let where = 'WHERE user_id = $1';
    if (from) { params.push(from); where += ` AND tanggal >= $${params.length}`; }
    if (to) { params.push(to); where += ` AND tanggal <= $${params.length}`; }
    const result = await pool.query(`SELECT * FROM schedules ${where} ORDER BY tanggal ASC, waktu_mulai ASC`, params);
    res.json({ message: 'Jadwal kegiatan berhasil diambil', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil jadwal' });
  }
};

const getScheduleById = async (req, res) => {
  const userId = req.user.userId;
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM schedules WHERE id = $1 AND user_id = $2', [id, userId]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    res.json({ message: 'Jadwal ditemukan', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil jadwal' });
  }
};

const createSchedule = async (req, res) => {
  const userId = req.user.userId;
  const { tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan } = req.body || {};
  if (!tanggal) return res.status(400).json({ message: 'Tanggal wajib diisi' });
  try {
    const result = await pool.query(
      `INSERT INTO schedules (user_id, tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [userId, tanggal, waktu_mulai || null, waktu_selesai || null, jenis || 'Posyandu rutin', judul || null, lokasi || null, petugas || null, target_peserta || null, keterangan || null]
    );
    res.status(201).json({ message: 'Jadwal kegiatan berhasil dibuat', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal membuat jadwal' });
  }
};

const updateSchedule = async (req, res) => {
  const userId = req.user.userId;
  const { id } = req.params;
  const { tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan } = req.body || {};
  try {
    const result = await pool.query(
      `UPDATE schedules SET
        tanggal = COALESCE($1, tanggal),
        waktu_mulai = COALESCE($2, waktu_mulai),
        waktu_selesai = COALESCE($3, waktu_selesai),
        jenis = COALESCE($4, jenis),
        judul = COALESCE($5, judul),
        lokasi = COALESCE($6, lokasi),
        petugas = COALESCE($7, petugas),
        target_peserta = COALESCE($8, target_peserta),
        keterangan = COALESCE($9, keterangan)
       WHERE id = $10 AND user_id = $11 RETURNING *`,
      [tanggal || null, waktu_mulai || null, waktu_selesai || null, jenis || null, judul || null, lokasi || null, petugas || null, target_peserta || null, keterangan || null, id, userId]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    res.json({ message: 'Jadwal berhasil diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui jadwal' });
  }
};

const deleteSchedule = async (req, res) => {
  const userId = req.user.userId;
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM schedules WHERE id = $1 AND user_id = $2', [id, userId]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    res.json({ message: 'Jadwal berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal menghapus jadwal' });
  }
};

module.exports = { getSchedules, getScheduleById, createSchedule, updateSchedule, deleteSchedule };