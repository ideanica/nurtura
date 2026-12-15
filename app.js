require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { migrate } = require('./migrate');

const app = express();
const port = process.env.PORT || 5000;
const frontendPublic = path.join(__dirname, 'public');

app.disable('x-powered-by');

// Origin tambahan dapat diatur lewat CORS_ORIGIN (dipisahkan koma). Bila tidak
// diatur, perilaku lama (izinkan semua origin) dipertahankan agar deployment
// yang memisahkan frontend dan backend tidak langsung rusak.
const allowedOrigins = String(process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors(allowedOrigins.length ? {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
} : undefined));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '1mb' }));

const { createRateLimiter } = require('./middlewares/rateLimit');
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 30),
});
app.use('/auth/login', authLimiter);
app.use('/auth/register', authLimiter);

const riwayatRoutes = require('./routes/riwayatRoutes');
app.use('/api', riwayatRoutes);
const authRoutes = require('./routes/authRoutes');
app.use('/auth', authRoutes);
const anakRoutes = require('./routes/anakRoutes');
app.use('/api', anakRoutes);
const docRoutes = require('./routes/docRoutes');
app.use('/api', docRoutes);
const statistikRoutes = require('./routes/statistikRoutes');
app.use('/api', statistikRoutes);
const profileRoutes = require('./routes/profileRoutes');
app.use('/api/profile', profileRoutes);
const immunizationRoutes = require('./routes/immunizationRoutes');
app.use('/api', immunizationRoutes);
const scheduleRoutes = require('./routes/scheduleRoutes');
app.use('/api', scheduleRoutes);
const reportRoutes = require('./routes/reportRoutes');
app.use('/api', reportRoutes);
const mlRoutes = require('./routes/mlRoutes');
app.use('/ml', mlRoutes);

// Hasil build Webpack berada di public/. Pada deployment Express, hasil build
// ini ikut ke bundle fungsi sehingga tetap perlu disajikan oleh Express.
app.use('/public', express.static(frontendPublic));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Carenest API' });
});

app.use(express.static(frontendPublic));
app.get(/^(?!\/(api|auth|ml|public)(\/|$)).*/, (req, res) => {
  res.sendFile(path.join(frontendPublic, 'index.html'));
});

// Pastikan semua kegagalan API dikembalikan sebagai JSON, bukan halaman HTML Express.
app.use((err, req, res, next) => {
  console.error(`[SERVER] ${req.method} ${req.originalUrl}:`, err);
  if (res.headersSent) return next(err);

  const status = Number(err.status || err.statusCode) || 500;
  const isApiRequest = /^(\/api|\/auth|\/ml)(\/|$)/.test(req.path);

  if (isApiRequest) {
    return res.status(status).json({
      error: true,
      message:
        status >= 500
          ? 'Server gagal memproses permintaan. Periksa koneksi database lalu coba lagi.'
          : err.message || 'Permintaan tidak dapat diproses.',
    });
  }

  return res.status(status).send('Terjadi kesalahan pada server.');
});

async function startServer() {
  try {
    // Migrasi otomatis hanya untuk server lokal. Di Vercel, jalankan `npm run migrate`
    // satu kali agar cold start fungsi tidak menjalankan DDL berulang kali.
    await migrate({ closePool: false });
    app.listen(port, () => {
      console.log(`Carenest server berjalan di http://localhost:${port}`);
    });
  } catch (error) {
    console.error('[SERVER] Gagal menyiapkan database. Server tidak dijalankan.', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

// Vercel mendeteksi dan menjalankan instance Express yang diekspor ini.
module.exports = app;
