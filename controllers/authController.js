const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const userModel = require('../models/userModel');
const { generateToken, verifyToken } = require('../utils/jwt');
const { USERNAME_PATTERN } = require('../utils/validation');

const normalizeCredentials = (body) => {
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  return { username, password };
};

// 🔐 REGISTER
const register = async (req, res) => {
  const { username, password } = normalizeCredentials(req.body);

  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({
      error: true,
      message: 'Username minimal 3 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda minus.',
    });
  }
  if (password.length < 6) {
    return res.status(400).json({
      error: true,
      message: 'Password minimal 6 karakter.',
    });
  }

  try {
    const userExist = await userModel.findByUsername(username);
    if (userExist) {
      return res.status(409).json({ error: true, message: 'Username sudah digunakan.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await userModel.createUser(username, hashedPassword, 'kader');

    res.status(201).json({ error: false, message: 'User Created' });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ error: true, message: 'Username sudah digunakan.' });
    }
    console.error('❌ Gagal registrasi:', error);
    res.status(500).json({ error: true, message: 'Registrasi gagal. Coba lagi.' });
  }
};

// 🔎 CEK KETERSEDIAAN USERNAME
const checkUsername = async (req, res) => {
  const username = typeof req.query.username === 'string' ? req.query.username.trim() : '';

  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({
      error: true,
      available: false,
      message: 'Username minimal 3 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda minus.',
    });
  }

  try {
    const userExist = await userModel.findByUsername(username);
    res.status(200).json({ error: false, available: !userExist });
  } catch (error) {
    console.error('❌ Gagal memeriksa username:', error);
    res.status(500).json({ error: true, message: 'Gagal memeriksa username. Coba lagi.' });
  }
};

// 🔑 LOGIN
const login = async (req, res) => {
  const { username, password } = normalizeCredentials(req.body);

  if (!username || !password) {
    return res.status(400).json({ error: true, message: 'Username dan password wajib diisi.' });
  }

  try {
    const user = await userModel.findByUsername(username);

    // Pesan dan status dibuat sama untuk username yang tidak ada maupun
    // password yang salah agar tidak memudahkan enumerasi akun.
    const isValid = user ? await bcrypt.compare(password, user.password) : false;
    if (!isValid) {
      return res.status(401).json({ error: true, message: 'Username atau password salah.' });
    }

    const token = generateToken({
      userId: user.id,
      username: user.username,
      role: user.role || 'kader',
      puskesmas_id: user.puskesmas_id || null,
      posyandu_id: user.posyandu_id || null,
    });

    res.status(200).json({
      error: false,
      message: 'success',
      loginResult: {
        userId: user.id,
        username: user.username,
        role: user.role || 'kader',
        puskesmas_id: user.puskesmas_id || null,
        posyandu_id: user.posyandu_id || null,
        token,
      },
    });
  } catch (error) {
    console.error('❌ Gagal login:', error);
    res.status(500).json({ error: true, message: 'Login gagal. Coba lagi.' });
  }
};

// 🙋‍♂️ GET PROFILE (protected)
const getProfile = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token missing' });

    const decoded = verifyToken(token);

    const result = await pool.query('SELECT id, username, role, puskesmas_id, posyandu_id FROM admin WHERE id = $1', [decoded.userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: '✅ Profil berhasil diambil',
      data: result.rows[0]
    });
  } catch (err) {
    console.error('[DEBUG] JWT Error:', err.message);
    res.status(401).json({ message: 'Token tidak valid atau expired' });
  }
};


// 🚪 LOGOUT (opsional, frontend hapus token)
const logout = (req, res) => {
  res.json({ message: '✅ Logout berhasil (hapus token di client)' });
};

module.exports = {
  register,
  checkUsername,
  login,
  getProfile,
  logout
};
