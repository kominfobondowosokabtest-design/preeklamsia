const db = require('../config/db');

/**
 * Membuat 5 handler CRUD standar (getAll, getById, create, update, remove)
 * untuk sebuah tabel, dengan whitelist kolom supaya aman dari SQL injection
 * lewat nama kolom yang tidak dikenal.
 *
 * @param {Object} opts
 * @param {string} opts.table       - nama tabel di database
 * @param {string} [opts.pk]        - nama primary key (default 'id')
 * @param {string[]} opts.columns   - daftar kolom yang boleh diisi lewat body
 * @param {string[]} [opts.searchable] - kolom yang bisa dicari lewat ?search=
 */
function buildCrud({ table, pk = 'id', columns, searchable = [] }) {
  // Ambil hanya field yang ada di whitelist `columns`, dan stringify jika JSON/object
  const prepareBody = (body) => {
    const data = {};
    columns.forEach((col) => {
      if (Object.prototype.hasOwnProperty.call(body, col)) {
        let val = body[col];
        if (val !== null && typeof val === 'object') {
          val = JSON.stringify(val);
        }
        data[col] = val;
      }
    });
    return data;
  };

  return {
    // GET /resource?page=1&limit=20&search=kata
    // GET /resource?all=true  -> ambil SEMUA baris tanpa paginasi (dipakai utk isi dropdown/relasi di form)
    async getAll(req, res) {
      try {
        const search = req.query.search;

        let where = '';
        let whereParams = [];
        if (search && searchable.length) {
          where = ' WHERE ' + searchable.map((c) => `${c} LIKE ?`).join(' OR ');
          whereParams = searchable.map(() => `%${search}%`);
        }

        // Mode "all": dipakai frontend untuk mengisi opsi dropdown relasi (mis. pilih Rumah Sakit saat tambah Dokter)
        if (req.query.all === 'true' || req.query.all === '1') {
          const [allRows] = await db.query(
            `SELECT * FROM ${table}${where} ORDER BY ${pk} ASC LIMIT 1000`,
            whereParams
          );
          return res.json({
            success: true,
            data: allRows,
            meta: { total: allRows.length, page: 1, limit: allRows.length },
          });
        }

        const page = Math.max(Number(req.query.page) || 1, 1);
        const limit = Math.min(Number(req.query.limit) || 20, 100);
        const offset = (page - 1) * limit;

        const [rows] = await db.query(
          `SELECT * FROM ${table}${where} ORDER BY ${pk} DESC LIMIT ? OFFSET ?`,
          [...whereParams, limit, offset]
        );
        const [countRows] = await db.query(
          `SELECT COUNT(*) as total FROM ${table}${where}`,
          whereParams
        );

        res.json({
          success: true,
          data: rows,
          meta: { total: countRows[0].total, page, limit },
        });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // GET /resource/:id
    async getById(req, res) {
      try {
        const [rows] = await db.query(`SELECT * FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
        if (!rows.length) {
          return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        }
        res.json({ success: true, data: rows[0] });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // POST /resource
    async create(req, res) {
      try {
        const data = prepareBody(req.body);
        if (!Object.keys(data).length) {
          return res.status(400).json({ success: false, message: 'Tidak ada data valid untuk disimpan' });
        }
        const cols = Object.keys(data);
        const placeholders = cols.map(() => '?').join(', ');
        const values = cols.map((c) => data[c]);

        const [result] = await db.query(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
          values
        );
        const [rows] = await db.query(`SELECT * FROM ${table} WHERE ${pk} = ?`, [result.insertId]);
        res.status(201).json({ success: true, message: 'Data berhasil ditambahkan', data: rows[0] });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // PUT /resource/:id
    async update(req, res) {
      try {
        const data = prepareBody(req.body);
        if (!Object.keys(data).length) {
          return res.status(400).json({ success: false, message: 'Tidak ada data valid untuk diupdate' });
        }
        const cols = Object.keys(data);
        const setClause = cols.map((c) => `${c} = ?`).join(', ');
        const values = [...cols.map((c) => data[c]), req.params.id];

        const [result] = await db.query(`UPDATE ${table} SET ${setClause} WHERE ${pk} = ?`, values);
        if (!result.affectedRows) {
          return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        }
        const [rows] = await db.query(`SELECT * FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
        res.json({ success: true, message: 'Data berhasil diupdate', data: rows[0] });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },

    // DELETE /resource/:id
    async remove(req, res) {
      try {
        const [result] = await db.query(`DELETE FROM ${table} WHERE ${pk} = ?`, [req.params.id]);
        if (!result.affectedRows) {
          return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        }
        res.json({ success: true, message: 'Data berhasil dihapus' });
      } catch (err) {
        res.status(500).json({ success: false, message: err.message });
      }
    },
  };
}

module.exports = buildCrud;
