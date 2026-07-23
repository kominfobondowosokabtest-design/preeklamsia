const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `tutorial_edukasi`
module.exports = buildCrud({
  table: 'tutorial_edukasi',
  pk: 'id',
  columns: [
    "kategori_resiko_id",
    "judul",
    "ringkasan",
    "konten",
    "tipe_konten",
    "url_video",
    "thumbnail",
    "urutan",
    "is_active"
  ],
  searchable: ["judul", "ringkasan"],
});
