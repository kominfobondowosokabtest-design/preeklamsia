const db = require('../config/db');

async function summary(req, res) {
  try {
    const [[{ total_pasien }]] = await db.query('SELECT COUNT(*) as total_pasien FROM pasien');
    const [[{ total_skrining }]] = await db.query('SELECT COUNT(*) as total_skrining FROM pemeriksaan_skrining');
    const [[{ total_rs }]] = await db.query('SELECT COUNT(*) as total_rs FROM rumah_sakit');
    const [[{ total_dokter }]] = await db.query('SELECT COUNT(*) as total_dokter FROM dokter');

    const [byKategori] = await db.query(`
      SELECT k.nama_kategori, k.warna_hex, COUNT(s.id) as jumlah
      FROM master_kategori_resiko k
      LEFT JOIN pemeriksaan_skrining s ON s.kategori_resiko_id = k.id
      GROUP BY k.id, k.nama_kategori, k.warna_hex, k.urutan
      ORDER BY k.urutan
    `);

    const [skriningTerbaru] = await db.query(`
      SELECT s.id, p.nik, u.nama as nama_pasien, s.tanggal_periksa, s.total_skor,
             k.nama_kategori, k.warna_hex
      FROM pemeriksaan_skrining s
      JOIN pasien p ON p.id = s.pasien_id
      JOIN users u ON u.id = p.user_id
      LEFT JOIN master_kategori_resiko k ON k.id = s.kategori_resiko_id
      ORDER BY s.tanggal_periksa DESC
      LIMIT 5
    `);

    res.json({
      success: true,
      data: { total_pasien, total_skrining, total_rs, total_dokter, byKategori, skriningTerbaru },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { summary };
