const db = require('../config/db');

/**
 * GET /api/pasien/:id/profil
 *
 * Endpoint gabungan (bukan CRUD generik) untuk mengisi halaman
 * Beranda & Profil di app Flutter. Menggabungkan beberapa tabel
 * karena data yang dibutuhkan tersebar:
 *  - nama, email, no_hp, foto        -> tabel users
 *  - data kehamilan & riwayat medis  -> tabel pasien
 *  - tanda vital terakhir            -> tabel pemeriksaan_skrining (+ kategori risiko)
 *  - jadwal kontrol berikutnya       -> tabel jadwal_kontrol (+ dokter + rumah_sakit)
 *
 * :id di sini adalah pasien.id (sama seperti GET /api/pasien/:id biasa).
 */
async function getProfil(req, res) {
    try {
        const { id } = req.params;

        // 1. Data pasien + nama/kontak dari users + nama faskes terdaftar
        const [pasienRows] = await db.query(
            `SELECT p.id, p.user_id, p.nik, p.tanggal_lahir, p.alamat, p.kecamatan, p.kabupaten,
              p.golongan_darah, p.hpht, p.hpl, p.usia_kehamilan_saat_daftar, p.kehamilan_ke,
              p.jumlah_anak_hidup, p.riwayat_hipertensi, p.riwayat_preeklamsia_lalu,
              p.riwayat_diabetes, p.fasyankes_id, fk.nama AS fasyankes_nama,
              u.nama AS nama_pasien, u.email, u.no_hp, u.foto
       FROM pasien p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN rumah_sakit fk ON fk.id = p.fasyankes_id
       WHERE p.id = ?`,
            [id]
        );

        if (!pasienRows.length) {
            return res.status(404).json({ success: false, message: 'Pasien tidak ditemukan' });
        }
        const pasien = pasienRows[0];

        // Usia kehamilan berjalan (minggu), dihitung dari HPHT ke hari ini
        let usia_kehamilan_minggu = null;
        if (pasien.hpht) {
            const diffHari = Math.floor((Date.now() - new Date(pasien.hpht).getTime()) / 86400000);
            usia_kehamilan_minggu = diffHari >= 0 ? Math.floor(diffHari / 7) : null;
        }

        // 2. Tanda vital / hasil skrining terakhir + kategori risiko
        const [skriningRows] = await db.query(
            `SELECT s.id, s.tanggal_periksa, s.usia_kehamilan_minggu, s.tekanan_sistol, s.tekanan_diastol,
              s.protein_urin, s.berat_badan, s.tinggi_badan, s.bmi, s.gejala_umum, s.gejala_berat,
              s.rekomendasi_hasil, s.tindak_lanjut_hasil,
              k.nama_kategori, k.tingkat, k.warna_hex
       FROM pemeriksaan_skrining s
       LEFT JOIN master_kategori_resiko k ON k.id = s.kategori_resiko_id
       WHERE s.pasien_id = ?
       ORDER BY s.tanggal_periksa DESC
       LIMIT 1`,
            [id]
        );
        const vital_terakhir = skriningRows[0] || null;

        // Berat badan sesi sebelumnya, untuk hitung kenaikan BB di kartu Beranda
        const [skriningSebelumRows] = await db.query(
            `SELECT berat_badan FROM pemeriksaan_skrining
       WHERE pasien_id = ?
       ORDER BY tanggal_periksa DESC
       LIMIT 1 OFFSET 1`,
            [id]
        );
        const beratSebelumnya = skriningSebelumRows[0]?.berat_badan ?? null;
        const kenaikan_berat_badan =
            vital_terakhir && vital_terakhir.berat_badan != null && beratSebelumnya != null
                ? Number((vital_terakhir.berat_badan - beratSebelumnya).toFixed(1))
                : null;

        // 3. Jadwal kontrol berikutnya yang belum lewat
        const [jadwalRows] = await db.query(
            `SELECT j.id, j.tanggal_kontrol, j.status, j.catatan,
              d.nama AS nama_dokter, d.spesialisasi,
              rs.nama AS nama_rumah_sakit, rs.alamat AS alamat_rumah_sakit
       FROM jadwal_kontrol j
       LEFT JOIN dokter d ON d.id = j.dokter_id
       LEFT JOIN rumah_sakit rs ON rs.id = j.rumah_sakit_id
       WHERE j.pasien_id = ? AND j.status = 'terjadwal' AND j.tanggal_kontrol >= NOW()
       ORDER BY j.tanggal_kontrol ASC
       LIMIT 1`,
            [id]
        );

        res.json({
            success: true,
            data: {
                pasien: { ...pasien, usia_kehamilan_minggu },
                vital_terakhir,
                kenaikan_berat_badan,
                jadwal_berikutnya: jadwalRows[0] || null,
            },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
}

module.exports = { getProfil };