# API Skrining Preeklamsia

REST API CRUD (Create, Read, Update, Delete) untuk seluruh tabel pada skema `db_preeklamsia.sql`.
Dibuat dengan Express + mysql2 (promise pool, parameterized query).

## Instalasi

```bash
npm install
cp .env.example .env
# lalu edit .env sesuaikan kredensial MySQL kamu
```

Pastikan database sudah dibuat dari file `db_preeklamsia.sql` (import lewat phpMyAdmin/CLI):

```bash
mysql -u root -p < db_preeklamsia.sql
```

## Menjalankan

```bash
npm run dev     # pakai nodemon, auto-restart
# atau
npm start
```

Server default jalan di `http://localhost:5000`.

## Struktur Project

```
preeklamsia-api/
├── config/db.js              # koneksi mysql2 pool
├── utils/crudFactory.js      # generator 5 handler CRUD standar
├── controllers/*.controller.js   # 1 file per tabel, pakai crudFactory
├── routes/_crudRoutes.js     # generator router Express standar
├── routes/*.routes.js        # 1 file per tabel
├── routes/index.js           # mounting semua route ke /api
└── server.js                 # entry point
```

## Cara Kerja CRUD Generic

Setiap tabel didefinisikan lewat `buildCrud({ table, pk, columns, searchable })`
di file controller-nya. `columns` adalah whitelist field yang boleh diisi lewat
body request (mencegah mass-assignment ke kolom yang tidak diinginkan).
Field bertipe objek/array (mis. `fasilitas`, `jadwal_praktik`, `gejala_tambahan`)
otomatis di-stringify jadi JSON sebelum disimpan.

Kalau butuh endpoint kustom (misal cari rumah sakit terdekat pakai haversine,
atau hitung skor skrining otomatis dari beberapa parameter), tinggal tambah
method baru di controller terkait — tidak perlu ubah `crudFactory.js`.

## Daftar Endpoint

Semua endpoint mendukung pola yang sama:

| Method | Path                    | Keterangan                          |
|--------|--------------------------|--------------------------------------|
| GET    | `/api/{resource}`        | List data (support `?page=&limit=&search=`) |
| GET    | `/api/{resource}/:id`    | Detail 1 data                        |
| POST   | `/api/{resource}`        | Tambah data baru                     |
| PUT    | `/api/{resource}/:id`    | Update data                          |
| DELETE | `/api/{resource}/:id`    | Hapus data                           |

Daftar `{resource}`:

- `/api/roles`
- `/api/users`
- `/api/pasien`
- `/api/master-kategori-resiko`
- `/api/master-parameter-resiko`
- `/api/master-nilai-parameter`
- `/api/pemeriksaan-skrining`
- `/api/detail-skrining-parameter`
- `/api/rumah-sakit`
- `/api/dokter`
- `/api/riwayat-pengobatan`
- `/api/jadwal-kontrol`
- `/api/tutorial-edukasi`
- `/api/notifikasi`

## Contoh Request

Tambah rumah sakit:

```bash
curl -X POST http://localhost:5000/api/rumah-sakit \
  -H "Content-Type: application/json" \
  -d '{
    "nama": "RSUD dr. Koesnadi Bondowoso",
    "tipe": "RS",
    "kelas": "B",
    "alamat": "Jl. Achmad Yani No.63",
    "kecamatan": "Bondowoso",
    "no_telp": "0332-421118",
    "latitude": -7.9125,
    "longitude": 113.8214,
    "fasilitas": ["NICU", "USG 4D", "Laboratorium"],
    "is_rujukan_preeklamsia": 1
  }'
```

Ambil daftar pasien dengan pencarian NIK:

```bash
curl "http://localhost:5000/api/pasien?search=357801&page=1&limit=10"
```

Update kategori resiko:

```bash
curl -X PUT http://localhost:5000/api/master-kategori-resiko/1 \
  -H "Content-Type: application/json" \
  -d '{"skor_max": 6}'
```

## Format Response

Sukses:
```json
{ "success": true, "data": { ... } }
```

List (dengan meta pagination):
```json
{ "success": true, "data": [...], "meta": { "total": 42, "page": 1, "limit": 20 } }
```

Error:
```json
{ "success": false, "message": "pesan error" }
```
