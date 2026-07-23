const bcrypt = require('bcryptjs');
const buildCrud = require('../utils/crudFactory');

// CRUD dasar (generik) untuk tabel `users`. create/update DITIMPA di bawah
// supaya password selalu di-hash pakai bcrypt sebelum masuk database --
// crudFactory generik tidak tahu kolom mana yang sensitif, jadi kalau
// dipakai apa adanya, password yang diketik admin di form akan tersimpan
// PLAIN TEXT. Login (auth.controller.js) & scripts/createAdmin.js sudah
// benar pakai bcrypt; controller ini yang tadinya kelupaan.
const baseCrud = buildCrud({
  table: 'users',
  pk: 'id',
  columns: [
    'role_id',
    'nama',
    'email',
    'no_hp',
    'password',
    'foto',
    'is_active',
    'fcm_token',
  ],
  searchable: ['nama', 'email', 'no_hp'],
});

const SALT_ROUNDS = 10;

// Buang field `password` (hash) dari data yang mau dikirim ke client.
// Dipakai di getAll/getById/create/update supaya hash password TIDAK
// PERNAH ikut terkirim ke frontend (admin panel / mobile app), meskipun
// query SELECT * masih ambil semua kolom dari DB.
function stripPassword(row) {
  if (Array.isArray(row)) return row.map(stripPassword);
  if (row && typeof row === 'object') {
    const { password, ...rest } = row;
    return rest;
  }
  return row;
}

// Bungkus res supaya res.json(...) otomatis membersihkan field password
// dari body.data, tanpa perlu ubah setiap handler di crudFactory.
function withSanitizedResponse(res) {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (body && Object.prototype.hasOwnProperty.call(body, 'data')) {
      body.data = stripPassword(body.data);
    }
    return originalJson(body);
  };
  return res;
}

// POST /api/users -> hash password sebelum diteruskan ke crudFactory.create
async function create(req, res) {
  try {
    if (req.body.password) {
      if (String(req.body.password).length < 6) {
        return res
          .status(400)
          .json({ success: false, message: 'Password minimal 6 karakter' });
      }
      req.body.password = await bcrypt.hash(String(req.body.password), SALT_ROUNDS);
    }
    return baseCrud.create(req, withSanitizedResponse(res));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// PUT /api/users/:id -> hash password KALAU dikirim & tidak kosong.
// Kalau field password tidak disertakan (mis. admin cuma update nama/email
// lewat form edit), jangan sampai kolom password ikut ke-overwrite jadi
// kosong/undefined -- cukup dibuang dari body supaya kolom lama di DB
// tidak tersentuh sama sekali.
async function update(req, res) {
  try {
    if (req.body.password) {
      if (String(req.body.password).length < 6) {
        return res
          .status(400)
          .json({ success: false, message: 'Password minimal 6 karakter' });
      }
      req.body.password = await bcrypt.hash(String(req.body.password), SALT_ROUNDS);
    } else {
      delete req.body.password;
    }
    return baseCrud.update(req, withSanitizedResponse(res));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

async function getAll(req, res) {
  return baseCrud.getAll(req, withSanitizedResponse(res));
}

async function getById(req, res) {
  return baseCrud.getById(req, withSanitizedResponse(res));
}

module.exports = {
  ...baseCrud,
  getAll,
  getById,
  create,
  update,
};
