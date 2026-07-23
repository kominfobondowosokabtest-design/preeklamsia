const buildCrud = require('../utils/crudFactory');

// CRUD untuk tabel `riwayat_pengobatan`
module.exports = buildCrud({
  table: 'riwayat_pengobatan',
  pk: 'id',
  columns: [
    "pasien_id",
    "skrining_id",
    "rumah_sakit_id",
    "dokter_id",
    "tanggal",
    "jenis_tindakan",
    "nama_obat",
    "dosis",
    "diagnosa",
    "status",
    "catatan"
  ],
  searchable: ["nama_obat", "diagnosa"],
});
