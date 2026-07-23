const db = require('../config/db');
const buildCrud = require('../utils/crudFactory');
const { klasifikasikan, hitungBMI } = require('../utils/klasifikasi');

const baseCrud = buildCrud({
  table: 'pemeriksaan_skrining',
  pk: 'id',
  columns: [
    "pasien_id",
    "diperiksa_oleh",
    "tanggal_periksa",
    "usia_kehamilan_minggu",
    "tekanan_sistol",
    "tekanan_diastol",
    "protein_urin",
    "berat_badan",
    "tinggi_badan",
    "bmi",
    "gejala_umum",
    "gejala_berat",
    "total_skor",
    "kategori_resiko_id",
    "rekomendasi_hasil",
    "tindak_lanjut_hasil",
    "catatan",
    "latitude",
    "longitude"
  ],
  searchable: ["catatan"],
});

// POST /api/pemeriksaan-skrining
// Menghitung otomatis kategori resiko + rekomendasi berdasarkan
// tekanan darah dan gejala yang diinput (lihat utils/klasifikasi.js),
// lalu menyimpan hasil beserta snapshot rekomendasi & tindak lanjutnya.
async function create(req, res) {
  try {
    const {
      pasien_id,
      diperiksa_oleh = null,
      tanggal_periksa,
      usia_kehamilan_minggu = null,
      tekanan_sistol,
      tekanan_diastol,
      protein_urin = null,
      berat_badan = null,
      tinggi_badan = null,
      gejala_umum = null,
      gejala_berat = null,
      catatan = null,
      latitude = null,
      longitude = null,
    } = req.body;

    if (!pasien_id || tekanan_sistol == null || tekanan_diastol == null) {
      return res.status(400).json({
        success: false,
        message: 'pasien_id, tekanan_sistol, dan tekanan_diastol wajib diisi',
      });
    }

    const bmi = hitungBMI(berat_badan, tinggi_badan);
    const { kode_kategori } = klasifikasikan({
      sistol: tekanan_sistol,
      diastol: tekanan_diastol,
      gejalaUmum: gejala_umum,
      gejalaBerat: gejala_berat,
    });

    const [[kategori]] = await db.query(
      'SELECT * FROM master_kategori_resiko WHERE kode_kategori = ? LIMIT 1',
      [kode_kategori]
    );
    if (!kategori) {
      return res.status(500).json({
        success: false,
        message: `Master kategori resiko '${kode_kategori}' belum ada di database`,
      });
    }

    const [result] = await db.query(
      `INSERT INTO pemeriksaan_skrining
        (pasien_id, diperiksa_oleh, tanggal_periksa, usia_kehamilan_minggu,
         tekanan_sistol, tekanan_diastol, protein_urin, berat_badan, tinggi_badan, bmi,
         gejala_umum, gejala_berat, kategori_resiko_id, rekomendasi_hasil, tindak_lanjut_hasil,
         catatan, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pasien_id,
        diperiksa_oleh,
        tanggal_periksa || new Date(),
        usia_kehamilan_minggu,
        tekanan_sistol,
        tekanan_diastol,
        protein_urin,
        berat_badan,
        tinggi_badan,
        bmi,
        gejala_umum ? JSON.stringify(gejala_umum) : null,
        gejala_berat ? JSON.stringify(gejala_berat) : null,
        kategori.id,
        kategori.rekomendasi_umum,
        kategori.tindak_lanjut,
        catatan,
        latitude,
        longitude,
      ]
    );

    const [[hasil]] = await db.query(
      `SELECT s.*, k.kode_kategori, k.tingkat, k.nama_kategori, k.warna_hex,
              k.deskripsi as kategori_deskripsi
       FROM pemeriksaan_skrining s
       JOIN master_kategori_resiko k ON k.id = s.kategori_resiko_id
       WHERE s.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Skrining berhasil disimpan',
      data: hasil,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/pemeriksaan-skrining (tambahan info kategori dibanding CRUD generik)
async function getAll(req, res) {
  try {
    const pasienId = req.query.pasien_id;
    let where = '';
    const params = [];
    if (pasienId) {
      where = ' WHERE s.pasien_id = ?';
      params.push(pasienId);
    }

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;

    const isAll = req.query.all === 'true' || req.query.all === '1';

    const [rows] = await db.query(
      `SELECT s.*, k.kode_kategori, k.tingkat, k.nama_kategori, k.warna_hex
       FROM pemeriksaan_skrining s
       LEFT JOIN master_kategori_resiko k ON k.id = s.kategori_resiko_id
       ${where}
       ORDER BY s.tanggal_periksa DESC
       ${isAll ? '' : 'LIMIT ? OFFSET ?'}`,
      isAll ? params : [...params, limit, offset]
    );

    if (isAll) {
      return res.json({ success: true, data: rows, meta: { total: rows.length, page: 1, limit: rows.length } });
    }

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) as total FROM pemeriksaan_skrining s ${where}`,
      params
    );

    res.json({ success: true, data: rows, meta: { total, page, limit } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/pemeriksaan-skrining/:id
async function getById(req, res) {
  try {
    const [[row]] = await db.query(
      `SELECT s.*, k.kode_kategori, k.tingkat, k.nama_kategori, k.warna_hex,
              k.deskripsi as kategori_deskripsi
       FROM pemeriksaan_skrining s
       LEFT JOIN master_kategori_resiko k ON k.id = s.kategori_resiko_id
       WHERE s.id = ?`,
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
  create,
  getAll,
  getById,
};
