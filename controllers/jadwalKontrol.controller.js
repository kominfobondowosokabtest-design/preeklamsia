const db = require('../config/db');
const buildCrud = require('../utils/crudFactory');

const crud = buildCrud({
  table: 'jadwal_kontrol',
  pk: 'id',
  columns: [
    "pasien_id",
    "rumah_sakit_id",
    "dokter_id",
    "tanggal_kontrol",
    "status",
    "catatan"
  ],
  searchable: [],
});

// GET /api/jadwal-kontrol?pasien_id=&upcoming=true&status=&page=&limit=
//
// Override getAll bawaan crudFactory karena versi generik cuma
// `SELECT * FROM jadwal_kontrol` — tidak JOIN ke dokter/rumah_sakit
// (jadi Flutter tidak pernah dapat dokter_nama/rumah_sakit_nama), dan
// juga mengabaikan query pasien_id/upcoming/status yang dikirim
// Home & Profile untuk cari jadwal kontrol milik pasien yang sedang login.
//
// - pasien_id : filter jadwal milik pasien tsb
// - status    : filter status (terjadwal/selesai/batal)
// - upcoming  : kalau 'true'/'1', hanya jadwal berstatus 'terjadwal' dan
//               tanggal_kontrol >= sekarang, diurutkan dari yang terdekat
async function getAll(req, res) {
  try {
    const { pasien_id, status, upcoming } = req.query;

    const where = [];
    const params = [];

    if (pasien_id) {
      where.push('j.pasien_id = ?');
      params.push(pasien_id);
    }
    if (status) {
      where.push('j.status = ?');
      params.push(status);
    }
    if (upcoming === 'true' || upcoming === '1') {
      where.push("j.status = 'terjadwal' AND j.tanggal_kontrol >= NOW()");
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const isUpcoming = upcoming === 'true' || upcoming === '1';

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;

    const [rows] = await db.query(
      `SELECT j.id, j.pasien_id, j.rumah_sakit_id, j.dokter_id, j.tanggal_kontrol,
              j.status, j.catatan, j.created_at,
              d.nama AS dokter_nama, d.spesialisasi AS dokter_spesialisasi, d.no_hp AS dokter_no_hp,
              rs.nama AS rumah_sakit_nama, rs.alamat AS rumah_sakit_alamat, rs.no_telp AS rumah_sakit_telp
       FROM jadwal_kontrol j
       LEFT JOIN dokter d ON d.id = j.dokter_id
       LEFT JOIN rumah_sakit rs ON rs.id = j.rumah_sakit_id
       ${whereClause}
       ORDER BY j.tanggal_kontrol ${isUpcoming ? 'ASC' : 'DESC'}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM jadwal_kontrol j ${whereClause}`,
      params
    );

    res.json({
      success: true,
      data: rows,
      meta: { total: countRows[0].total, page, limit },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { ...crud, getAll };
