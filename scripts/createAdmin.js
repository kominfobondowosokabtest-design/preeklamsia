require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function run() {
  const [emailArg, passArg, namaArg] = process.argv.slice(2);
  const email = emailArg || 'admin@bondowosokab.go.id';
  const password = passArg || 'admin123';
  const nama = namaArg || 'Administrator';

  try {
    let [[roleAdmin]] = await db.query("SELECT id FROM roles WHERE kode_role = 'admin' LIMIT 1");
    let roleId = roleAdmin ? roleAdmin.id : null;

    if (!roleId) {
      const [result] = await db.query(
        "INSERT INTO roles (kode_role, nama_role) VALUES ('admin', 'Administrator')"
      );
      roleId = result.insertId;
      console.log('Role admin dibuat, id =', roleId);
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) {
      console.log(`⚠️  User dengan email ${email} sudah ada. Batal dibuat.`);
      process.exit(0);
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'INSERT INTO users (role_id, nama, email, password, is_active) VALUES (?, ?, ?, ?, 1)',
      [roleId, nama, email, hashed]
    );

    console.log('✅ Admin berhasil dibuat!');
    console.log('   Email   :', email);
    console.log('   Password:', password);
    console.log('   (segera login lalu ganti passwordnya)');
    process.exit(0);
  } catch (err) {
    console.error('❌ Gagal membuat admin:', err.message);
    process.exit(1);
  }
}

run();
