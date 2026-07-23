const db = require('../config/db');
const buildCrud = require('../utils/crudFactory');

const crud = buildCrud({
  table: 'rumah_sakit',
  pk: 'id',
  columns: [
    "nama",
    "tipe",
    "kelas",
    "alamat",
    "kecamatan",
    "kabupaten",
    "no_telp",
    "email",
    "latitude",
    "longitude",
    "fasilitas",
    "jam_operasional",
    "is_rujukan_preeklamsia",
    "foto",
    "is_active"
  ],
  searchable: ["nama", "alamat", "kecamatan"],
});

// GET /api/rumah-sakit/terdekat?lat=..&lng=..&limit=5&hanya_rujukan_preeklamsia=true
// Mengurutkan rumah_sakit berdasarkan jarak (km) dari lat/lng yang dikirim
// Flutter (hasil geolocator.getCurrentPosition()) memakai formula Haversine.
// jarak_km dihitung di SQL supaya bisa langsung dipakai untuk ORDER BY & filter.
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
    const hanyaRujukan =
      req.query.hanya_rujukan_preeklamsia === 'true' || req.query.hanya_rujukan_preeklamsia === '1';

    let where = 'WHERE is_active = 1';
    if (hanyaRujukan) {
      where += ' AND is_rujukan_preeklamsia = 1';
    }

    // Haversine formula (radius bumi ~6371 km)
    const [rows] = await db.query(
      `SELECT id, nama, tipe, kelas, alamat, kecamatan, kabupaten, no_telp, email,
              latitude, longitude, fasilitas, jam_operasional, is_rujukan_preeklamsia, foto,
              (6371 * ACOS(
                COS(RADIANS(?)) * COS(RADIANS(latitude)) *
                COS(RADIANS(longitude) - RADIANS(?)) +
                SIN(RADIANS(?)) * SIN(RADIANS(latitude))
              )) AS jarak_km
       FROM rumah_sakit
       ${where}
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
