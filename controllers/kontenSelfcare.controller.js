const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `konten_selfcare` (tips gaya hidup & self-care, umum utk semua pasien)
module.exports = buildCrud({
  table: 'konten_selfcare',
  pk: 'id',
  columns: [
    "kelompok",
    "icon",
    "judul",
    "deskripsi",
    "urutan",
    "is_active"
  ],
  searchable: ["judul", "deskripsi"],
});
