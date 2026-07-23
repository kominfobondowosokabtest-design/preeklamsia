const db = require('../config/db');
const buildCrud = require('../utils/crudFactory');

const crud = buildCrud({
  table: 'dokter',
  pk: 'id',
  columns: [
    "rumah_sakit_id",
    "nama",
    "no_str",
    "spesialisasi",
    "no_hp",
    "foto",
    "jadwal_praktik",
    "is_active"
  ],
  searchable: ["nama", "spesialisasi"],
});

// GET /api/dokter/terdekat?lat=..&lng=..&limit=5
// Dokter tidak punya lat/long sendiri, jadi jaraknya dihitung dari
// lat/long rumah_sakit tempat dokter tsb praktik (JOIN ke rumah_sakit).
async function getTerdekat(req, res) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Parameter lat dan lng wajib diisi dan harus berupa angka',
      });
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 50);

    const [rows] = await db.query(
      `SELECT d.id, d.nama, d.no_str, d.spesialisasi, d.no_hp, d.foto, d.jadwal_praktik,
              rs.id AS rumah_sakit_id, rs.nama AS rumah_sakit_nama, rs.alamat AS rumah_sakit_alamat,
              rs.no_telp AS rumah_sakit_telp, rs.latitude, rs.longitude,
              (6371 * ACOS(
                COS(RADIANS(?)) * COS(RADIANS(rs.latitude)) *
                COS(RADIANS(rs.longitude) - RADIANS(?)) +
                SIN(RADIANS(?)) * SIN(RADIANS(rs.latitude))
              )) AS jarak_km
       FROM dokter d
       JOIN rumah_sakit rs ON rs.id = d.rumah_sakit_id
       WHERE d.is_active = 1 AND rs.is_active = 1
       ORDER BY jarak_km ASC
       LIMIT ?`,
      [lat, lng, lat, limit]
    );

    const data = rows.map((r) => ({ ...r, jarak_km: r.jarak_km != null ? Number(r.jarak_km.toFixed(2)) : null }));

    res.json({ success: true, data, meta: { total: data.length, lat, lng } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { ...crud, getTerdekat };
