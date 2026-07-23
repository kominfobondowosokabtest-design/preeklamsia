const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `notifikasi`
module.exports = buildCrud({
  table: 'notifikasi',
  pk: 'id',
  columns: [
    "pasien_id",
    "judul",
    "pesan",
    "tipe",
    "referensi_id",
    "is_read"
  ],
  searchable: ["judul"],
});
