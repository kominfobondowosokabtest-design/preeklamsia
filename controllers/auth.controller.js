const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi' });
    }

    const [rows] = await db.query(
      `SELECT u.*, r.kode_role, r.nama_role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = ? LIMIT 1`,
      [email]
    );
    if (!rows.length) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Akun tidak aktif, hubungi admin' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const payload = { id: user.id, nama: user.nama, email: user.email, role: user.kode_role };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'rahasia_preeklamsia_ganti_di_env', {
      expiresIn: '8h',
    });

    let pasien = null;
    if (user.kode_role === 'pasien') {
      const [[pasienRow]] = await db.query('SELECT * FROM pasien WHERE user_id = ? LIMIT 1', [user.id]);
      pasien = pasienRow || null;
    }

    res.json({ success: true, data: { token, user: payload, pasien } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/auth/register (publik, tidak perlu token)
// Membuat akun (users, role = pasien) + profil pasien sekaligus dalam satu transaksi,
// termasuk usia_kehamilan_saat_daftar yang jadi patokan batas bawah dropdown minggu
// kehamilan di form skrining.
async function register(req, res) {
  const conn = await db.getConnection();
  try {
    const {
      nama,
      email,
      no_hp,
      password,
      usia_kehamilan_saat_daftar,
      nik = null,
      tanggal_lahir = null,
      alamat = null,
      kecamatan = null,
      kabupaten = 'Bondowoso',
      golongan_darah = '-',
      hpht = null,
      hpl = null,
      kehamilan_ke = 1,
      jumlah_anak_hidup = 0,
      riwayat_hipertensi = 0,
      riwayat_preeklamsia_lalu = 0,
      riwayat_diabetes = 0,
    } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi' });
    }
    if (
      usia_kehamilan_saat_daftar == null ||
      Number(usia_kehamilan_saat_daftar) < 1 ||
      Number(usia_kehamilan_saat_daftar) > 42
    ) {
      return res.status(400).json({
        success: false,
        message: 'Usia kehamilan saat daftar wajib diisi (1 - 42 minggu)',
      });
    }

    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }

    const [[roleRow]] = await conn.query("SELECT id FROM roles WHERE kode_role = 'pasien' LIMIT 1");
    if (!roleRow) {
      await conn.rollback();
      return res.status(500).json({ success: false, message: "Role 'pasien' belum ada di database" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [userResult] = await conn.query(
      'INSERT INTO users (role_id, nama, email, no_hp, password, is_active) VALUES (?, ?, ?, ?, ?, 1)',
      [roleRow.id, nama, email, no_hp || null, hashed]
    );
    const userId = userResult.insertId;

    const [pasienResult] = await conn.query(
      `INSERT INTO pasien
        (user_id, nik, tanggal_lahir, alamat, kecamatan, kabupaten, golongan_darah,
         hpht, hpl, usia_kehamilan_saat_daftar, kehamilan_ke, jumlah_anak_hidup,
         riwayat_hipertensi, riwayat_preeklamsia_lalu, riwayat_diabetes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId, nik, tanggal_lahir, alamat, kecamatan, kabupaten, golongan_darah,
        hpht, hpl, usia_kehamilan_saat_daftar, kehamilan_ke, jumlah_anak_hidup,
        riwayat_hipertensi, riwayat_preeklamsia_lalu, riwayat_diabetes,
      ]
    );
    const pasienId = pasienResult.insertId;

    await conn.commit();

    const payload = { id: userId, nama, email, role: 'pasien' };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'rahasia_preeklamsia_ganti_di_env', {
      expiresIn: '8h',
    });

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { token, user: payload, pasien_id: pasienId, usia_kehamilan_saat_daftar },
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
}

async function me(req, res) {
  res.json({ success: true, data: req.user });
}

// PUT /api/auth/fcm-token (butuh Bearer token)
// Menyimpan/mengganti FCM token perangkat untuk user yang SEDANG LOGIN
// (id-nya diambil dari req.user hasil verifyToken, bukan dari body/params
// -- supaya user A tidak bisa iseng menimpa fcm_token milik user B).
// Dipanggil dari app tiap kali: (1) baru saja login, (2) token FCM
// berubah (mis. app di-reinstall / token di-refresh oleh Firebase).
async function updateFcmToken(req, res) {
  try {
    const { fcm_token } = req.body;
    if (!fcm_token || typeof fcm_token !== 'string') {
      return res.status(400).json({ success: false, message: 'fcm_token wajib diisi' });
    }

    const [result] = await db.query('UPDATE users SET fcm_token = ? WHERE id = ?', [
      fcm_token,
      req.user.id,
    ]);
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }

    res.json({ success: true, message: 'FCM token berhasil disimpan' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { login, register, me, updateFcmToken };
