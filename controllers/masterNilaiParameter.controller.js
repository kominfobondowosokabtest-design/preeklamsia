const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `master_nilai_parameter`
module.exports = buildCrud({
  table: 'master_nilai_parameter',
  pk: 'id',
  columns: [
    "parameter_id",
    "label",
    "nilai_min",
    "nilai_max",
    "nilai_boolean",
    "skor"
  ],
  searchable: ["label"],
});
