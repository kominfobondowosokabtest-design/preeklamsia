const express = require('express');
const router = express.Router();

router.use('/roles', require('./roles.routes'));
router.use('/users', require('./users.routes'));
router.use('/pasien', require('./pasien.routes'));
router.use('/master-kategori-resiko', require('./masterKategoriResiko.routes'));
router.use('/master-parameter-resiko', require('./masterParameterResiko.routes'));
router.use('/master-nilai-parameter', require('./masterNilaiParameter.routes'));
router.use('/pemeriksaan-skrining', require('./pemeriksaanSkrining.routes'));
router.use('/detail-skrining-parameter', require('./detailSkriningParameter.routes'));
router.use('/rumah-sakit', require('./rumahSakit.routes'));
router.use('/dokter', require('./dokter.routes'));
router.use('/riwayat-pengobatan', require('./riwayatPengobatan.routes'));
router.use('/jadwal-kontrol', require('./jadwalKontrol.routes'));
router.use('/tutorial-edukasi', require('./tutorialEdukasi.routes'));
router.use('/konten-selfcare', require('./kontenSelfcare.routes'));
router.use('/notifikasi', require('./notifikasi.routes'));
router.use('/fcm', require('./fcm.routes'));

router.use('/dashboard', require('./dashboard.routes'));

module.exports = router;
