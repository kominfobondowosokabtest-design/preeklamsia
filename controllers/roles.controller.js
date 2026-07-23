const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `roles`
module.exports = buildCrud({
  table: 'roles',
  pk: 'id',
  columns: [
    "kode_role",
    "nama_role"
  ],
  searchable: ["kode_role", "nama_role"],
});
