const { initializeApp, cert, getApps } = require('firebase-admin/app');
const path = require('path');

// Path ke service account key. Bisa dioverride lewat .env (FCM_SERVICE_ACCOUNT_PATH),
// tapi default-nya sudah mengarah ke file yang kamu taruh di /config.
const serviceAccountPath = process.env.FCM_SERVICE_ACCOUNT_PATH
  ? path.resolve(process.env.FCM_SERVICE_ACCOUNT_PATH)
  : path.join(__dirname, 'preeklamsia-1802d-2cac71497e99.json');

let firebaseApp;

if (!getApps().length) {
  const serviceAccount = require(serviceAccountPath);
  firebaseApp = initializeApp({
    credential: cert(serviceAccount),
  });
  console.log('✅ Firebase Admin (FCM) berhasil diinisialisasi');
} else {
  firebaseApp = getApps()[0];
}

module.exports = firebaseApp;
