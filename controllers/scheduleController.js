const pool = require('../config/database');
const { isDateOnly, parsePositiveInt } = require('../utils/validation');

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const normalizeTime = (value) => {
  if (value == null || value === '') return null;
  const raw = String(value).trim();
  return TIME_PATTERN.test(raw) ? raw : undefined;
};

const validateSchedulePayload = (body) => {
  const payload = {
    tanggal: body?.tanggal == null || body.tanggal === '' ? null : String(body.tanggal).trim(),
    waktu_mulai: normalizeTime(body?.waktu_mulai),
    waktu_selesai: normalizeTime(body?.waktu_selesai),
    jenis: body?.jenis ? String(body.jenis).trim() : null,
    judul: body?.judul ? String(body.judul).trim() : null,
    lokasi: body?.lokasi ? String(body.lokasi).trim() : null,
    petugas: body?.petugas ? String(body.petugas).trim() : null,
    target_peserta: body?.target_peserta ? String(body.target_peserta).trim() : null,
    keterangan: body?.keterangan ? String(body.keterangan).trim() : null,
  };

  if (payload.tanggal !== null && !isDateOnly(payload.tanggal)) {
    return { error: 'Format tanggal jadwal harus YYYY-MM-DD dan merupakan tanggal yang valid.' };
  }
  if (payload.waktu_mulai === undefined || payload.waktu_selesai === undefined) {
    return { error: 'Format waktu harus HH:MM atau HH:MM:SS.' };
  }
  if (payload.waktu_mulai && payload.waktu_selesai && payload.waktu_selesai < payload.waktu_mulai) {
    return { error: 'Waktu selesai tidak boleh lebih awal dari waktu mulai.' };
  }
  return { data: payload };
};

const getSchedules = async (req, res) => {
  const userId = req.user.userId;
  const { from, to } = req.query;
  if (from && !isDateOnly(String(from))) {
    return res.status(400).json({ message: 'Parameter from harus tanggal YYYY-MM-DD yang valid.' });
  }
  if (to && !isDateOnly(String(to))) {
    return res.status(400).json({ message: 'Parameter to harus tanggal YYYY-MM-DD yang valid.' });
  }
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
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID jadwal tidak valid' });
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
  const validated = validateSchedulePayload(req.body || {});
  if (validated.error) return res.status(400).json({ message: validated.error });
  const { tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan } = validated.data;
  if (!tanggal) return res.status(400).json({ message: 'Tanggal wajib diisi' });
  try {
    const result = await pool.query(
      `INSERT INTO schedules (user_id, tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [userId, tanggal, waktu_mulai, waktu_selesai, jenis || 'Posyandu rutin', judul, lokasi, petugas, target_peserta, keterangan]
    );
    res.status(201).json({ message: 'Jadwal kegiatan berhasil dibuat', data: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal membuat jadwal' });
  }
};

const updateSchedule = async (req, res) => {
  const userId = req.user.userId;
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID jadwal tidak valid' });
  const validated = validateSchedulePayload(req.body || {});
  if (validated.error) return res.status(400).json({ message: validated.error });
  const { tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan } = validated.data;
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
      [tanggal, waktu_mulai, waktu_selesai, jenis, judul, lokasi, petugas, target_peserta, keterangan, id, userId]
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
  const id = parsePositiveInt(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID jadwal tidak valid' });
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