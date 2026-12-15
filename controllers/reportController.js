const pool = require('../config/database');
const { isDateOnly } = require('../utils/validation');

// Cegah formula injection saat file CSV dibuka di spreadsheet.
const sanitizeCsvValue = (value) => {
  const text = String(value);
  const trimmed = text.trimStart();
  if (/^[=@\t\r]/.test(trimmed) || /^-[A-Za-z]/.test(trimmed) || /^\+[A-Za-z]/.test(trimmed)) {
    return `'${text}`;
  }
  return text;
};

const getReportPemeriksaan = async (req, res) => {
  const userId = req.user.userId;
  const { from, to, status, format } = req.query;
  if (from && !isDateOnly(String(from))) {
    return res.status(400).json({ message: 'Parameter from harus tanggal YYYY-MM-DD yang valid.' });
  }
  if (to && !isDateOnly(String(to))) {
    return res.status(400).json({ message: 'Parameter to harus tanggal YYYY-MM-DD yang valid.' });
  }
  try {
    const params = [userId];
    let where = 'WHERE s.user_id = $1';
    if (from) { params.push(from); where += ` AND r.tanggal_pemeriksaan >= $${params.length}`; }
    if (to) { params.push(to); where += ` AND r.tanggal_pemeriksaan <= $${params.length}`; }
    if (status) { params.push(status); where += ` AND COALESCE(r.status_gizi, r.status) = $${params.length}`; }

    const result = await pool.query(
      `SELECT r.id, s.nama, s.nomor_identitas, s.jenis_kelamin, s.tanggal_lahir,
              r.tanggal_pemeriksaan, r.umur_bulan, r.tinggi_badan, r.berat_badan,
              r.lingkar_kepala, r.haz, COALESCE(r.status_gizi, r.status) AS status_gizi,
              r.ml_label, r.catatan
       FROM riwayat_pemeriksaan r
       JOIN status_anak s ON s.id = r.anak_id
       ${where}
       ORDER BY r.tanggal_pemeriksaan DESC, r.id DESC`,
      params
    );

    if (format === 'csv') {
      const header = ['id','nama','nomor_identitas','jenis_kelamin','tanggal_lahir','tanggal_pemeriksaan','umur_bulan','tinggi_badan','berat_badan','lingkar_kepala','haz','status_gizi','ml_label','catatan'];
      const rows = result.rows.map((r) => header.map((h) => {
        const v = r[h];
        if (v == null) return '';
        const s = sanitizeCsvValue(v);
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(','));
      const csv = [header.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="laporan-pemeriksaan.csv"');
      return res.send(csv);
    }

    res.json({ message: 'Laporan pemeriksaan berhasil diambil', data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil laporan' });
  }
};

// Dashboard summary: status gizi counts + overdue immunization count
const getDashboardSummary = async (req, res) => {
  const userId = req.user.userId;
  try {
    const statusCounts = await pool.query(
      `SELECT COALESCE(label, 'Belum diklasifikasi') AS status, COUNT(*)::int AS jumlah
       FROM status_anak
       WHERE user_id = $1 AND last_checkup_at IS NOT NULL
       GROUP BY label`,
      [userId]
    );
    const overdue = await pool.query(
      `SELECT COUNT(*)::int AS jumlah
       FROM status_anak s
       CROSS JOIN vaccines v
       LEFT JOIN child_immunizations ci
         ON ci.anak_id = s.id AND ci.vaccine_id = v.id
       WHERE s.user_id = $1
         AND v.aktif = TRUE
         AND s.tanggal_lahir IS NOT NULL
         AND (s.tanggal_lahir + make_interval(months => v.usia_bulan))::date < CURRENT_DATE
         AND COALESCE(ci.status, 'belum') IN ('belum','terjadwal')`,
      [userId]
    );
    const upcoming = await pool.query(
      `SELECT COUNT(*)::int AS jumlah FROM schedules WHERE user_id = $1 AND tanggal >= CURRENT_DATE`,
      [userId]
    );
    res.json({
      message: 'Ringkasan dashboard',
      data: {
        status_gizi: statusCounts.rows,
        imunisasi_terlambat: overdue.rows[0]?.jumlah || 0,
        kegiatan_mendatang: upcoming.rows[0]?.jumlah || 0,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil ringkasan' });
  }
};

module.exports = { getReportPemeriksaan, getDashboardSummary };