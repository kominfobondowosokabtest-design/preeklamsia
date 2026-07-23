/**
 * Mesin klasifikasi risiko preeklamsia.
 *
 * Berdasarkan dokumen klasifikasi dari client (rujukan: Kepmenkes RI No.
 * HK.01.07/Menkes/91/2017, Pedoman POGI, ACOG 2020, ISSHP 2021):
 *
 *  1. rendah              -> TD < 140/90, tanpa gejala
 *  2. sedang_pemantauan   -> TD >= 140/90 (satu kali), tanpa gejala berat
 *  3. sedang_waspada      -> TD >= 140/90 + salah satu gejala umum
 *  4. berat               -> TD >= 160/110 (berapa pun gejalanya) ATAU disertai gejala berat
 *
 * Gejala umum (checklist input): sakit_kepala_hebat, pandangan_kabur,
 * nyeri_ulu_hati, mual_muntah_berat, bengkak_mendadak, oliguria, sesak_napas
 *
 * Gejala berat / tanda darurat: kejang, pandangan_sangat_kabur, sesak_napas_berat
 */

const GEJALA_UMUM_KEYS = [
  'sakit_kepala_hebat',
  'pandangan_kabur',
  'nyeri_ulu_hati',
  'mual_muntah_berat',
  'bengkak_mendadak',
  'oliguria',
  'sesak_napas',
];

const GEJALA_BERAT_KEYS = [
  'kejang',
  'pandangan_sangat_kabur',
  'sesak_napas_berat',
];

function adaGejalaAktif(gejalaObj, keys) {
  if (!gejalaObj || typeof gejalaObj !== 'object') return false;
  return keys.some((k) => gejalaObj[k] === true || gejalaObj[k] === 1 || gejalaObj[k] === '1');
}

/**
 * @param {Object} input
 * @param {number} input.sistol
 * @param {number} input.diastol
 * @param {Object} [input.gejalaUmum]  - { sakit_kepala_hebat: bool, ... }
 * @param {Object} [input.gejalaBerat] - { kejang: bool, ... }
 * @returns {{ kode_kategori: string, alasan: string }}
 */
function klasifikasikan({ sistol, diastol, gejalaUmum, gejalaBerat }) {
  const s = Number(sistol) || 0;
  const d = Number(diastol) || 0;

  const hipertensiBerat = s >= 160 || d >= 110;
  const hipertensiRingan = s >= 140 || d >= 90;
  const punyaGejalaBerat = adaGejalaAktif(gejalaBerat, GEJALA_BERAT_KEYS);
  const punyaGejalaUmum = adaGejalaAktif(gejalaUmum, GEJALA_UMUM_KEYS);

  // 4. Kondisi darurat: TD >= 160/110 (berapapun gejalanya) ATAU disertai gejala berat
  if (hipertensiBerat || punyaGejalaBerat) {
    return {
      kode_kategori: 'berat',
      alasan: hipertensiBerat
        ? 'Tekanan darah >= 160/110 mmHg'
        : 'Terdapat gejala berat/tanda darurat (kejang, pandangan sangat kabur, atau sesak napas berat)',
    };
  }

  // 3. Perlu waspada: TD >= 140/90 + salah satu gejala umum
  if (hipertensiRingan && punyaGejalaUmum) {
    return {
      kode_kategori: 'sedang_waspada',
      alasan: 'Tekanan darah >= 140/90 mmHg disertai gejala',
    };
  }

  // 2. Perlu pemantauan: TD >= 140/90, tanpa gejala berat
  if (hipertensiRingan) {
    return {
      kode_kategori: 'sedang_pemantauan',
      alasan: 'Tekanan darah >= 140/90 mmHg, tanpa gejala',
    };
  }

  // 1. Rendah: TD < 140/90, tanpa gejala
  return {
    kode_kategori: 'rendah',
    alasan: 'Tekanan darah < 140/90 mmHg, tanpa gejala',
  };
}

function hitungBMI(beratBadanKg, tinggiBadanCm) {
  const berat = Number(beratBadanKg);
  const tinggi = Number(tinggiBadanCm);
  if (!berat || !tinggi) return null;
  const tinggiM = tinggi / 100;
  const bmi = berat / (tinggiM * tinggiM);
  return Math.round(bmi * 100) / 100;
}

module.exports = { klasifikasikan, hitungBMI, GEJALA_UMUM_KEYS, GEJALA_BERAT_KEYS };
