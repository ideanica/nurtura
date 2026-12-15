const pool = require('../config/database');
const { logAudit } = require('../utils/audit');
const { isDateOnly, isFutureDateOnly, parsePositiveInt } = require('../utils/validation');

const normalizePhone = (value) => String(value || '').trim();

const normalizeGender = (value) => {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'laki-laki') return 'Laki-laki';
  if (raw === 'perempuan') return 'Perempuan';
  return null;
};

// Validasi ID dan data identitas yang dipakai oleh create & update.
const validateIdentity = (body) => {
  const nama = String(body?.nama || '').trim();
  const nomorIdentitas = String(body?.nomor_identitas || '').trim();
  const namaOrangTua = String(body?.nama_orang_tua || '').trim();
  const alamat = String(body?.alamat || '').trim();
  const telepon = normalizePhone(body?.no_telepon_orang_tua);
  const tanggalLahir = String(body?.tanggal_lahir || '').trim();
  const jenisKelamin = normalizeGender(body?.jenis_kelamin);

  if (!nama || !nomorIdentitas || !jenisKelamin || !tanggalLahir || !namaOrangTua || !alamat || !telepon) {
    return { error: 'Nama lengkap, nomor identitas, jenis kelamin, tanggal lahir, nama orang tua/wali, alamat, dan nomor telepon wajib diisi.' };
  }

  if (!isDateOnly(tanggalLahir)) {
    return { error: 'Format tanggal lahir harus YYYY-MM-DD dan merupakan tanggal yang valid.' };
  }

  if (isFutureDateOnly(tanggalLahir)) {
    return { error: 'Tanggal lahir tidak boleh berada di masa depan.' };
  }

  return {
    data: {
      nama,
      nomor_identitas: nomorIdentitas,
      jenis_kelamin: jenisKelamin,
      tanggal_lahir: tanggalLahir,
      nama_orang_tua: namaOrangTua,
      alamat,
      no_telepon_orang_tua: telepon,
      posyandu: body?.posyandu ? String(body.posyandu).trim() : null,
      foto_url: body?.foto_url || null,
    },
  };
};

const getAllStatusAnak = async (req, res) => {
  const userId = req.user.userId;
  try {
    const result = await pool.query(`
      SELECT *
      FROM status_anak
      WHERE user_id = $1
      ORDER BY nama ASC, created_at DESC
    `, [userId]);
    res.json({ message: 'Data anak berhasil diambil', data: result.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Gagal mengambil data anak' });
  }
};

const getAnakById = async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const userId = req.user.userId;
  if (!id) {
    return res.status(400).json({ message: 'ID anak tidak valid' });
  }
  try {
    const result = await pool.query(
      `SELECT * FROM status_anak WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Data anak tidak ditemukan' });
    }
    res.json({ message: 'Data anak berhasil ditemukan', data: result.rows[0] });
  } catch (error) {
    console.error('Gagal mengambil data anak:', error);
    res.status(500).json({ message: 'Gagal mengambil data anak' });
  }
};

const createAnak = async (req, res) => {
  const userId = req.user.userId;
  const validated = validateIdentity(req.body || {});
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }
  const {
    nama,
    nomor_identitas,
    jenis_kelamin,
    tanggal_lahir,
    nama_orang_tua,
    alamat,
    no_telepon_orang_tua,
    posyandu,
    foto_url,
  } = validated.data;

  try {
    const result = await pool.query(`
      INSERT INTO status_anak (
        user_id,
        nama,
        nomor_identitas,
        jenis_kelamin,
        tanggal_lahir,
        nama_orang_tua,
        alamat,
        no_telepon_orang_tua,
        posyandu,
        foto_url,
        updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,CURRENT_TIMESTAMP)
      RETURNING *
    `, [
      userId,
      String(nama).trim(),
      String(nomor_identitas).trim(),
      jenis_kelamin,
      tanggal_lahir,
      String(nama_orang_tua).trim(),
      String(alamat).trim(),
      normalizePhone(no_telepon_orang_tua),
      posyandu ? String(posyandu).trim() : null,
      foto_url || null,
    ]);

    logAudit(userId, 'CREATE', 'anak', result.rows[0].id, { nama: result.rows[0].nama });
    res.status(201).json({
      message: 'Data identitas anak berhasil disimpan',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Gagal menambahkan data anak:', error);
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Nomor identitas tersebut sudah terdaftar.' });
    }
    res.status(500).json({ message: 'Gagal menambahkan data anak' });
  }
};

const updateAnakById = async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const userId = req.user.userId;
  if (!id) {
    return res.status(400).json({ message: 'ID anak tidak valid' });
  }
  const validated = validateIdentity(req.body || {});
  if (validated.error) {
    return res.status(400).json({ message: validated.error });
  }
  const {
    nama,
    nomor_identitas,
    jenis_kelamin,
    tanggal_lahir,
    nama_orang_tua,
    alamat,
    no_telepon_orang_tua,
    posyandu,
    foto_url,
  } = validated.data;

  try {
    const result = await pool.query(`
      UPDATE status_anak
      SET nama = $1,
          nomor_identitas = $2,
          jenis_kelamin = $3,
          tanggal_lahir = $4,
          nama_orang_tua = $5,
          alamat = $6,
          no_telepon_orang_tua = $7,
          posyandu = $8,
          foto_url = $9,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $10 AND user_id = $11
      RETURNING *
    `, [
      String(nama).trim(),
      String(nomor_identitas).trim(),
      jenis_kelamin,
      tanggal_lahir,
      String(nama_orang_tua).trim(),
      String(alamat).trim(),
      normalizePhone(no_telepon_orang_tua),
      posyandu ? String(posyandu).trim() : null,
      foto_url || null,
      id,
      userId,
    ]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Data anak tidak ditemukan' });
    }

    res.json({ message: 'Identitas anak berhasil diperbarui', data: result.rows[0] });
  } catch (error) {
    console.error('Gagal update data anak:', error);
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Nomor identitas tersebut sudah digunakan anak lain.' });
    }
    res.status(500).json({ message: 'Gagal memperbarui data anak' });
  }
};

const deleteAnakById = async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const userId = req.user.userId;
  if (!id) {
    return res.status(400).json({ message: 'ID anak tidak valid' });
  }
  try {
    const result = await pool.query(
      `DELETE FROM status_anak WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Data anak tidak ditemukan' });
    }
    logAudit(userId, 'DELETE', 'anak', Number(id), {});
    res.json({ message: 'Data anak dan seluruh riwayat pemeriksaannya berhasil dihapus' });
  } catch (error) {
    console.error('Gagal hapus data anak:', error);
    res.status(500).json({ message: 'Gagal menghapus data anak' });
  }
};

module.exports = {
  getAllStatusAnak,
  getAnakById,
  createAnak,
  updateAnakById,
  deleteAnakById,
};
