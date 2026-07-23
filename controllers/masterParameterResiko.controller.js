const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `master_parameter_resiko`
module.exports = buildCrud({
  table: 'master_parameter_resiko',
  pk: 'id',
  columns: [
    "kode_parameter",
    "nama_parameter",
    "satuan",
    "tipe_input",
    "bobot",
    "is_active",
    "urutan"
  ],
  searchable: ["kode_parameter", "nama_parameter"],
});
