-- =====================================================================
-- DATABASE: db_preeklamsia
-- Skema untuk Aplikasi Skrining & Edukasi Resiko Preeklamsia
-- =====================================================================

CREATE DATABASE IF NOT EXISTS db_preeklamsia
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_preeklamsia;

-- =====================================================================
-- 1. ROLE & USER
-- =====================================================================

CREATE TABLE roles (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  kode_role     VARCHAR(20) NOT NULL UNIQUE,   -- admin, bidan, nakes, pasien
  nama_role     VARCHAR(50) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  role_id       INT NOT NULL,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(100) UNIQUE,
  no_hp         VARCHAR(20),
  password      VARCHAR(255) NOT NULL,
  foto          VARCHAR(255) NULL,
  is_active     TINYINT(1) DEFAULT 1,
  fcm_token     VARCHAR(255) NULL,             -- untuk push notification
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- Data spesifik pasien (ibu hamil)
CREATE TABLE pasien (
  id                BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id           BIGINT NOT NULL UNIQUE,
  nik               VARCHAR(16) UNIQUE,
  tanggal_lahir     DATE,
  alamat            TEXT,
  kecamatan         VARCHAR(100),
  kabupaten         VARCHAR(100) DEFAULT 'Bondowoso',
  golongan_darah    ENUM('A','B','AB','O','-') DEFAULT '-',
  hpht              DATE NULL,                  -- hari pertama haid terakhir
  hpl               DATE NULL,                  -- hari perkiraan lahir
  usia_kehamilan_saat_daftar INT NULL,          -- usia kehamilan (minggu) saat pasien mendaftar,
                                                 -- jadi batas bawah pilihan minggu di form skrining (maks 42 minggu)
  kehamilan_ke      INT DEFAULT 1,
  jumlah_anak_hidup INT DEFAULT 0,
  riwayat_hipertensi        TINYINT(1) DEFAULT 0,
  riwayat_preeklamsia_lalu  TINYINT(1) DEFAULT 0,
  riwayat_diabetes          TINYINT(1) DEFAULT 0,
  latitude          DECIMAL(10,7) NULL,
  longitude         DECIMAL(10,7) NULL,
  fasyankes_id      BIGINT NULL,                -- puskesmas/faskes tempat terdaftar (opsional, FK ke rumah_sakit)
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =====================================================================
-- 2. MASTER KATEGORI & PARAMETER RESIKO
-- =====================================================================

-- Kategori hasil akhir skrining, mengikuti klasifikasi dari dokumen klinis client
-- (Kepmenkes RI No. HK.01.07/Menkes/91/2017, POGI, ACOG 2020, ISSHP 2021):
--  1. rendah              -> TD < 140/90, tanpa gejala
--  2. sedang_pemantauan   -> TD >= 140/90 (satu kali), tanpa gejala berat
--  3. sedang_waspada      -> TD >= 140/90 + salah satu gejala umum
--  4. berat               -> TD >= 160/110 (berapa pun gejalanya) ATAU disertai gejala berat
CREATE TABLE master_kategori_resiko (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  kode_kategori   VARCHAR(30) NOT NULL UNIQUE,  -- rendah, sedang_pemantauan, sedang_waspada, berat
  tingkat         ENUM('rendah','sedang','berat') NOT NULL DEFAULT 'rendah', -- pengelompokan umum utk UI (badge, filter)
  nama_kategori   VARCHAR(50) NOT NULL,      -- Risiko Rendah, Perlu Pemantauan, Perlu Waspada, Kondisi Darurat
  skor_min        DECIMAL(6,2) NULL,         -- legacy, tidak dipakai lagi oleh mesin klasifikasi (lihat utils/klasifikasi.js di API)
  skor_max        DECIMAL(6,2) NULL,         -- legacy, tidak dipakai lagi oleh mesin klasifikasi
  warna_hex       VARCHAR(7) DEFAULT '#00A651', -- untuk badge UI (hijau/kuning/oranye/merah)
  deskripsi       TEXT,
  rekomendasi_umum TEXT,                     -- rekomendasi umum/gaya hidup untuk kategori ini
  tindak_lanjut   TEXT,                      -- instruksi tindak lanjut sesuai dokumen (mis. "Segera ke IGD/RS, jangan menunda")
  urutan          INT DEFAULT 0
);

-- Master parameter yang dinilai (tekanan darah, protein urin, usia, dll)
CREATE TABLE master_parameter_resiko (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  kode_parameter  VARCHAR(50) NOT NULL UNIQUE,  -- tekanan_sistol, protein_urin, usia, bmi, riwayat_hipertensi
  nama_parameter  VARCHAR(100) NOT NULL,
  satuan          VARCHAR(20) NULL,             -- mmHg, mg/dL, tahun, kg/m2
  tipe_input      ENUM('numeric','boolean','select') DEFAULT 'numeric',
  bobot           DECIMAL(5,2) DEFAULT 1.00,    -- pengali skor jika perlu
  is_active       TINYINT(1) DEFAULT 1,
  urutan          INT DEFAULT 0
);

-- Rentang nilai & skor per parameter, mis:
-- tekanan_sistol: 90-119 -> skor 0 | 120-139 -> skor 1 | >=140 -> skor 3
CREATE TABLE master_nilai_parameter (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  parameter_id    INT NOT NULL,
  label           VARCHAR(100) NOT NULL,        -- "Sistol >= 140 mmHg"
  nilai_min       DECIMAL(8,2) NULL,
  nilai_max       DECIMAL(8,2) NULL,
  nilai_boolean   TINYINT(1) NULL,              -- dipakai jika tipe_input = boolean
  skor            DECIMAL(6,2) NOT NULL,
  FOREIGN KEY (parameter_id) REFERENCES master_parameter_resiko(id) ON DELETE CASCADE
);

-- =====================================================================
-- 3. SKRINING / PEMERIKSAAN
-- =====================================================================

CREATE TABLE pemeriksaan_skrining (
  id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
  pasien_id             BIGINT NOT NULL,
  diperiksa_oleh        BIGINT NULL,           -- users.id (bidan/nakes), NULL jika self-checkup
  tanggal_periksa       DATETIME NOT NULL,
  usia_kehamilan_minggu INT NULL,
  tekanan_sistol        INT NULL,
  tekanan_diastol       INT NULL,
  protein_urin          DECIMAL(6,2) NULL,
  berat_badan           DECIMAL(5,2) NULL,
  tinggi_badan          DECIMAL(5,2) NULL,
  bmi                   DECIMAL(5,2) NULL,
  -- gejala umum (Kepmenkes/POGI): sakit_kepala_hebat, pandangan_kabur, nyeri_ulu_hati,
  -- mual_muntah_berat, bengkak_mendadak, oliguria, sesak_napas -> masing2 boolean
  gejala_umum           JSON NULL,
  -- gejala berat/tanda darurat: kejang, pandangan_sangat_kabur, sesak_napas_berat -> masing2 boolean
  gejala_berat          JSON NULL,
  total_skor            DECIMAL(6,2) DEFAULT 0,   -- legacy, tidak dipakai lagi oleh mesin klasifikasi
  kategori_resiko_id    INT NULL,
  rekomendasi_hasil     TEXT NULL,             -- snapshot rekomendasi_umum kategori pada saat skrining dibuat
  tindak_lanjut_hasil   TEXT NULL,             -- snapshot tindak_lanjut kategori pada saat skrining dibuat
  catatan               TEXT,
  latitude              DECIMAL(10,7) NULL,
  longitude             DECIMAL(10,7) NULL,
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE CASCADE,
  FOREIGN KEY (diperiksa_oleh) REFERENCES users(id),
  FOREIGN KEY (kategori_resiko_id) REFERENCES master_kategori_resiko(id)
);

-- Detail skor per parameter dalam satu sesi skrining (untuk audit/transparansi hasil)
CREATE TABLE detail_skrining_parameter (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  skrining_id     BIGINT NOT NULL,
  parameter_id    INT NOT NULL,
  nilai_input     VARCHAR(50) NOT NULL,
  skor            DECIMAL(6,2) NOT NULL,
  FOREIGN KEY (skrining_id) REFERENCES pemeriksaan_skrining(id) ON DELETE CASCADE,
  FOREIGN KEY (parameter_id) REFERENCES master_parameter_resiko(id)
);

-- =====================================================================
-- 4. RUMAH SAKIT & DOKTER
-- =====================================================================

CREATE TABLE rumah_sakit (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  nama            VARCHAR(150) NOT NULL,
  tipe            ENUM('RS','Puskesmas','Klinik','Bidan Praktik Mandiri') DEFAULT 'RS',
  kelas           VARCHAR(10) NULL,             -- kelas A/B/C/D (khusus RS)
  alamat          TEXT,
  kecamatan       VARCHAR(100),
  kabupaten       VARCHAR(100) DEFAULT 'Bondowoso',
  no_telp         VARCHAR(30),
  email           VARCHAR(100) NULL,
  latitude        DECIMAL(10,7) NOT NULL,
  longitude       DECIMAL(10,7) NOT NULL,
  fasilitas       JSON NULL,                    -- ["NICU","USG 4D","Lab PA",...]
  jam_operasional VARCHAR(100) NULL,
  is_rujukan_preeklamsia TINYINT(1) DEFAULT 0,   -- flag punya layanan penanganan preeklamsia
  foto            VARCHAR(255) NULL,
  is_active       TINYINT(1) DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE dokter (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  rumah_sakit_id  BIGINT NOT NULL,
  nama            VARCHAR(100) NOT NULL,
  no_str          VARCHAR(50) NULL,             -- Surat Tanda Registrasi
  spesialisasi    VARCHAR(100) DEFAULT 'Obstetri & Ginekologi',
  no_hp           VARCHAR(20) NULL,
  foto            VARCHAR(255) NULL,
  jadwal_praktik  JSON NULL,                    -- [{"hari":"Senin","jam":"08:00-12:00"}, ...]
  is_active       TINYINT(1) DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rumah_sakit_id) REFERENCES rumah_sakit(id) ON DELETE CASCADE
);

-- =====================================================================
-- 5. RIWAYAT PENGOBATAN & JADWAL KONTROL
-- =====================================================================

CREATE TABLE riwayat_pengobatan (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  pasien_id       BIGINT NOT NULL,
  skrining_id     BIGINT NULL,                  -- terkait hasil skrining mana (opsional)
  rumah_sakit_id  BIGINT NULL,
  dokter_id       BIGINT NULL,
  tanggal         DATE NOT NULL,
  jenis_tindakan  VARCHAR(150) NULL,            -- rawat jalan, rawat inap, induksi, dll
  nama_obat       VARCHAR(150) NULL,
  dosis           VARCHAR(50) NULL,
  diagnosa        TEXT NULL,
  status          ENUM('berlangsung','selesai','dirujuk') DEFAULT 'berlangsung',
  catatan         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE CASCADE,
  FOREIGN KEY (skrining_id) REFERENCES pemeriksaan_skrining(id),
  FOREIGN KEY (rumah_sakit_id) REFERENCES rumah_sakit(id),
  FOREIGN KEY (dokter_id) REFERENCES dokter(id)
);

CREATE TABLE jadwal_kontrol (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  pasien_id       BIGINT NOT NULL,
  rumah_sakit_id  BIGINT NULL,
  dokter_id       BIGINT NULL,
  tanggal_kontrol DATETIME NOT NULL,
  status          ENUM('terjadwal','selesai','batal') DEFAULT 'terjadwal',
  catatan         TEXT,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE CASCADE,
  FOREIGN KEY (rumah_sakit_id) REFERENCES rumah_sakit(id),
  FOREIGN KEY (dokter_id) REFERENCES dokter(id)
);

-- =====================================================================
-- 6. TUTORIAL / EDUKASI PER KATEGORI RESIKO
-- =====================================================================

CREATE TABLE tutorial_edukasi (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  kategori_resiko_id  INT NOT NULL,
  judul               VARCHAR(200) NOT NULL,
  ringkasan           VARCHAR(255) NULL,
  konten              LONGTEXT NULL,             -- HTML/markdown artikel
  tipe_konten         ENUM('artikel','video','infografis') DEFAULT 'artikel',
  url_video           VARCHAR(255) NULL,
  thumbnail           VARCHAR(255) NULL,
  urutan              INT DEFAULT 0,
  is_active           TINYINT(1) DEFAULT 1,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (kategori_resiko_id) REFERENCES master_kategori_resiko(id) ON DELETE CASCADE
);

-- =====================================================================
-- 6b. TIPS GAYA HIDUP & SELF-CARE (umum, tidak terikat kategori resiko)
--     Sumber: dokumen "Kategori/Klasifikasi" dari client, bagian
--     "Rekomendasi Gaya Hidup & Self-Care"
-- =====================================================================

CREATE TABLE konten_selfcare (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  kelompok        ENUM('makan_sehat','gerak_istirahat','pantau_periksa') NOT NULL,
  icon            VARCHAR(10) NULL,          -- emoji, contoh: 🧂 🍌 ☕ 🚶 🛌 ⚠️ 🩺 📅 🚨
  judul           VARCHAR(150) NOT NULL,
  deskripsi       TEXT NOT NULL,
  urutan          INT DEFAULT 0,
  is_active       TINYINT(1) DEFAULT 1,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- 7. NOTIFIKASI (opsional, pengingat kontrol/edukasi)
-- =====================================================================

CREATE TABLE notifikasi (
  id              BIGINT AUTO_INCREMENT PRIMARY KEY,
  pasien_id       BIGINT NOT NULL,
  judul           VARCHAR(150) NOT NULL,
  pesan           TEXT NOT NULL,
  tipe            ENUM('reminder_kontrol','hasil_skrining','edukasi','umum') DEFAULT 'umum',
  referensi_id    BIGINT NULL,                  -- id skrining/jadwal_kontrol terkait
  is_read         TINYINT(1) DEFAULT 0,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE CASCADE
);

-- =====================================================================
-- INDEX TAMBAHAN
-- =====================================================================

CREATE INDEX idx_skrining_pasien_tanggal ON pemeriksaan_skrining(pasien_id, tanggal_periksa);
CREATE INDEX idx_riwayat_pasien ON riwayat_pengobatan(pasien_id, tanggal);
CREATE INDEX idx_rs_lokasi ON rumah_sakit(latitude, longitude);
CREATE INDEX idx_dokter_rs ON dokter(rumah_sakit_id);
CREATE INDEX idx_tutorial_kategori ON tutorial_edukasi(kategori_resiko_id);
CREATE INDEX idx_selfcare_kelompok ON konten_selfcare(kelompok);

-- =====================================================================
-- SEED DATA CONTOH: Master Kategori Resiko
-- =====================================================================

INSERT INTO master_kategori_resiko
  (kode_kategori, tingkat, nama_kategori, warna_hex, deskripsi, rekomendasi_umum, tindak_lanjut, urutan) VALUES
('rendah', 'rendah', 'Risiko Rendah', '#00A651',
  'Tekanan darah < 140/90 mmHg, tanpa gejala',
  'Lanjutkan kontrol ANC rutin sesuai jadwal. Jaga pola makan rendah garam, cukup kalium, istirahat cukup, dan tidur miring ke kiri.',
  'Tidak ada tindakan darurat, lanjutkan kontrol ANC rutin sesuai jadwal.', 1),
('sedang_pemantauan', 'sedang', 'Perlu Pemantauan', '#FFC107',
  'Tekanan darah >= 140/90 mmHg (satu kali pengukuran), tanpa gejala berat',
  'Ukur ulang tekanan darah dalam beberapa jam. Kurangi garam, perbanyak kalium, cukup istirahat, dan pantau tekanan darah mandiri secara berkala.',
  'Ukur ulang tekanan darah dalam beberapa jam, dan jadwalkan kontrol ANC lebih awal dari jadwal semula.', 2),
('sedang_waspada', 'sedang', 'Perlu Waspada', '#FF7A00',
  'Tekanan darah >= 140/90 mmHg disertai salah satu gejala (sakit kepala hebat, pandangan kabur, nyeri ulu hati, dsb.)',
  'Segera periksakan diri, jangan ditunda sampai jadwal kontrol berikutnya. Hindari aktivitas berat dan pantau gejala secara ketat.',
  'Segera periksa ke bidan/Puskesmas/fasilitas kesehatan terdekat dalam 24 jam.', 3),
('berat', 'berat', 'Kondisi Darurat', '#E53935',
  'Tekanan darah >= 160/110 mmHg (berapa pun gejalanya), ATAU disertai gejala berat (kejang, pandangan sangat kabur, sesak napas berat)',
  'Jangan menunda, kondisi ini membutuhkan penanganan medis segera oleh tenaga kesehatan.',
  'Segera ke IGD/Rumah Sakit, jangan menunda.', 4);

-- Seed konten self-care (dari dokumen "Rekomendasi Gaya Hidup & Self-Care")
INSERT INTO konten_selfcare (kelompok, icon, judul, deskripsi, urutan) VALUES
('makan_sehat', '🧂', 'Kurangi Garam', 'Batasi garam maksimal 1 sendok teh sehari, hindari makanan olahan dan cepat saji.', 1),
('makan_sehat', '🍌', 'Perbanyak Kalium', 'Pisang, alpukat, dan sayuran hijau membantu jaga tekanan darah tetap stabil.', 2),
('makan_sehat', '☕', 'Kurangi Kafein', 'Kurangi kopi/teh kental secara bertahap agar tekanan darah lebih terkontrol.', 3),
('gerak_istirahat', '🚶', 'Jalan Santai Tiap Hari', 'Aktivitas ringan seperti jalan kaki atau senam hamil baik untuk sirkulasi darah.', 1),
('gerak_istirahat', '🛌', 'Tidur Cukup & Miring Kiri', 'Posisi tidur miring ke kiri membantu aliran darah ke rahim lebih lancar.', 2),
('gerak_istirahat', '⚠️', 'Hindari Aktivitas Berat', 'Jangan angkat beban berat atau memaksakan diri saat lelah.', 3),
('pantau_periksa', '🩺', 'Cek Tekanan Darah Rutin', 'Catat tekanan darah secara berkala di aplikasi untuk memantau perubahan.', 1),
('pantau_periksa', '📅', 'Jangan Lewatkan Kontrol ANC', 'Kontrol rutin membantu deteksi dini yang tidak bisa digantikan pemeriksaan mandiri.', 2),
('pantau_periksa', '🚨', 'Kenali Tanda Bahaya', 'Sakit kepala hebat, pandangan kabur, atau nyeri ulu hati? Segera periksa ke faskes.', 3);

-- Contoh master parameter
INSERT INTO master_parameter_resiko (kode_parameter, nama_parameter, satuan, tipe_input, urutan) VALUES
('usia', 'Usia Ibu', 'tahun', 'numeric', 1),
('tekanan_sistol', 'Tekanan Darah Sistol', 'mmHg', 'numeric', 2),
('tekanan_diastol', 'Tekanan Darah Diastol', 'mmHg', 'numeric', 3),
('protein_urin', 'Protein Urin', 'mg/dL', 'numeric', 4),
('bmi', 'Indeks Massa Tubuh (BMI)', 'kg/m2', 'numeric', 5),
('riwayat_hipertensi', 'Riwayat Hipertensi Sebelumnya', NULL, 'boolean', 6),
('riwayat_preeklamsia_lalu', 'Riwayat Preeklamsia Kehamilan Sebelumnya', NULL, 'boolean', 7);

-- Contoh rentang skor untuk tekanan_sistol (parameter_id = 2)
INSERT INTO master_nilai_parameter (parameter_id, label, nilai_min, nilai_max, skor) VALUES
(2, 'Normal (< 120)', 0, 119, 0),
(2, 'Waspada (120 - 139)', 120, 139, 2),
(2, 'Tinggi (>= 140)', 140, 999, 5);
