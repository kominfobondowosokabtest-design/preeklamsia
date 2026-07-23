const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_preeklamsia',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Tes koneksi saat server start
pool.getConnection()
  .then((conn) => {
    console.log('✅ Koneksi database berhasil');
    conn.release();
  })
  .catch((err) => {
    console.error('❌ Gagal konek database:', err.message);
  });

module.exports = pool;
