const pool = require('../config/database');

// Deployment lama mungkin belum memiliki field profil terbaru.
// Pastikan schema minimum tersedia sebelum endpoint profil membaca/menulis data.
const ensureProfileSchema = async () => {
  await pool.query(`
    ALTER TABLE klinik_anak_profile
    ADD COLUMN IF NOT EXISTS desa_kelurahan VARCHAR(150),
    ADD COLUMN IF NOT EXISTS foto_url TEXT,
    ADD COLUMN IF NOT EXISTS deskripsi TEXT;
  `);
};

// GET - Ambil profil Klinik Anak user yang login
const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    await ensureProfileSchema();

    const result = await pool.query(
      `SELECT p.*, a.username
       FROM klinik_anak_profile p
       INNER JOIN admin a ON a.id = p.user_id
       WHERE p.user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        message: 'Belum ada profil Klinik Anak',
        data: null
      });
    }

    res.json({
      message: '✅ Profil ditemukan',
      data: result.rows[0]
    });
  } catch (err) {
    console.error('❌ Error getProfile:', err.message);
    res.status(500).json({ message: 'Gagal mengambil profil' });
  }
};

// POST - Buat profil Klinik Anak baru
const createProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const body = req.body || {};
    const namaKlinikAnak = String(body.nama_klinik_anak || '').trim();
    if (!namaKlinikAnak) {
      return res.status(400).json({ message: 'Nama Klinik Anak wajib diisi' });
    }
    const alamat = body.alamat == null ? null : String(body.alamat).trim() || null;
    const desaKelurahan = body.desa_kelurahan == null ? null : String(body.desa_kelurahan).trim() || null;
    const deskripsi = body.deskripsi == null ? null : String(body.deskripsi).trim() || null;
    const fotoUrl = body.foto_url || null;
    await ensureProfileSchema();

    const existing = await pool.query(
      'SELECT * FROM klinik_anak_profile WHERE user_id = $1',
      [userId]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Profil sudah ada, gunakan PUT untuk update' });
    }

    const result = await pool.query(
      `INSERT INTO klinik_anak_profile (user_id, nama_klinik_anak, alamat, desa_kelurahan, foto_url, deskripsi)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, namaKlinikAnak, alamat, desaKelurahan, fotoUrl, deskripsi]
    );

    res.status(201).json({ message: '✅ Profil berhasil dibuat', data: result.rows[0] });
  } catch (err) {
    console.error('❌ Error createProfile:', err.message);
    res.status(500).json({ message: 'Gagal membuat profil' });
  }
};

// PUT - Update profil Klinik Anak. Hanya field yang dikirim yang diubah agar
// permintaan parsial tidak menghapus data yang sudah ada.
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const body = req.body || {};
    await ensureProfileSchema();

    const fields = [];
    const params = [];

    const pushField = (column, value) => {
      params.push(value);
      fields.push(`${column} = $${params.length}`);
    };

    if (Object.prototype.hasOwnProperty.call(body, 'nama_klinik_anak')) {
      const nama = String(body.nama_klinik_anak || '').trim();
      if (!nama) {
        return res.status(400).json({ message: 'Nama Klinik Anak tidak boleh kosong' });
      }
      pushField('nama_klinik_anak', nama);
    }
    if (Object.prototype.hasOwnProperty.call(body, 'alamat')) {
      pushField('alamat', body.alamat == null ? null : String(body.alamat).trim() || null);
    }
    if (Object.prototype.hasOwnProperty.call(body, 'desa_kelurahan')) {
      pushField('desa_kelurahan', body.desa_kelurahan == null ? null : String(body.desa_kelurahan).trim() || null);
    }
    if (Object.prototype.hasOwnProperty.call(body, 'foto_url')) {
      pushField('foto_url', body.foto_url || null);
    }
    if (Object.prototype.hasOwnProperty.call(body, 'deskripsi')) {
      pushField('deskripsi', body.deskripsi == null ? null : String(body.deskripsi).trim() || null);
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data profil yang dikirim untuk diperbarui' });
    }

    params.push(userId);
    const result = await pool.query(
      `UPDATE klinik_anak_profile
       SET ${fields.join(', ')}
       WHERE user_id = $${params.length}
       RETURNING *`,
      params
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Profil Klinik Anak tidak ditemukan' });
    }

    res.json({ message: '✅ Profil berhasil diperbarui', data: result.rows[0] });
  } catch (err) {
    console.error('❌ Error updateProfile:', err.message);
    res.status(500).json({ message: 'Gagal mengupdate profil' });
  }
};

module.exports = {
  getProfile,
  createProfile,
  updateProfile
};
