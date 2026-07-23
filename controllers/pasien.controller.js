const db = require('../config/db');
const buildCrud = require('../utils/crudFactory');

// CRUD dasar untuk tabel `pasien` (dipakai untuk create/update/remove)
const baseCrud = buildCrud({
  table: 'pasien',
  pk: 'id',
  columns: [
    "user_id",
    "nik",
    "tanggal_lahir",
    "alamat",
    "kecamatan",
    "kabupaten",
    "golongan_darah",
    "hpht",
    "hpl",
    "usia_kehamilan_saat_daftar",
    "kehamilan_ke",
    "jumlah_anak_hidup",
    "riwayat_hipertensi",
    "riwayat_preeklamsia_lalu",
    "riwayat_diabetes",
    "latitude",
    "longitude",
    "fasyankes_id"
  ],
  searchable: ["nik", "alamat", "kecamatan"],
});

// GET /api/pasien (tambahan join ke `users` & `rumah_sakit` dibanding CRUD
// generik, supaya response ikut membawa `nama`/`email`/`no_hp` pasien, dan
// `fasyankes_nama` (nama rumah sakit/puskesmas) di samping `fasyankes_id`
// yang tetap angka ID aslinya -- dipakai admin (Vue) supaya bisa tampilkan
// nama faskes tanpa lookup tambahan, tapi tetap bisa pre-select dropdown
// pakai ID-nya.
async function getAll(req, res) {
  try {
    const search = req.query.search;

    let where = '';
    let params = [];
    if (search) {
      where = ' WHERE p.nik LIKE ? OR p.alamat LIKE ? OR p.kecamatan LIKE ? OR u.nama LIKE ?';
      params = [`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`];
    }

    const baseSelect = `
      SELECT p.*, u.nama, u.email, u.no_hp, rs.nama AS fasyankes_nama
      FROM pasien p
      LEFT JOIN users u ON u.id = p.user_id
      LEFT JOIN rumah_sakit rs ON rs.id = p.fasyankes_id
      ${where}
    `;

    // Mode "all": dipakai frontend untuk mengisi opsi dropdown relasi (mis. pilih Pasien saat tambah Jadwal Kontrol)
    if (req.query.all === 'true' || req.query.all === '1') {
      const [allRows] = await db.query(`${baseSelect} ORDER BY p.id ASC LIMIT 1000`, params);
      return res.json({
        success: true,
        data: allRows,
        meta: { total: allRows.length, page: 1, limit: allRows.length },
      });
    }

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;

    const [rows] = await db.query(`${baseSelect} ORDER BY p.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM pasien p LEFT JOIN users u ON u.id = p.user_id${where}`,
      params
    );

    res.json({ success: true, data: rows, meta: { total, page, limit } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/pasien/:id
async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT p.*, u.nama, u.email, u.no_hp, rs.nama AS fasyankes_nama
       FROM pasien p
       LEFT JOIN users u ON u.id = p.user_id
       LEFT JOIN rumah_sakit rs ON rs.id = p.fasyankes_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = {
  ...baseCrud,
  getAll,
  getById,
};