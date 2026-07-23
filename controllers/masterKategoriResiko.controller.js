const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `master_kategori_resiko`
module.exports = buildCrud({
  table: 'master_kategori_resiko',
  pk: 'id',
  columns: [
    "kode_kategori",
    "tingkat",
    "nama_kategori",
    "skor_min",
    "skor_max",
    "warna_hex",
    "deskripsi",
    "rekomendasi_umum",
    "tindak_lanjut",
    "urutan"
  ],
  searchable: ["nama_kategori"],
});
