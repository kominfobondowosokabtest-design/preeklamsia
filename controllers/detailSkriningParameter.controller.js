const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `detail_skrining_parameter`
module.exports = buildCrud({
  table: 'detail_skrining_parameter',
  pk: 'id',
  columns: [
    "skrining_id",
    "parameter_id",
    "nilai_input",
    "skor"
  ],
  searchable: [],
});
