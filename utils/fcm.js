const { getMessaging } = require('firebase-admin/messaging');
const firebaseApp = require('../config/firebase');
const db = require('../config/db');

const messaging = getMessaging(firebaseApp);

/**
 * Kirim push notification langsung ke satu FCM token.
 * @param {string} token - FCM registration token perangkat tujuan
 * @param {string} title
 * @param {string} body
 * @param {object} [data] - payload tambahan, semua value akan otomatis di-stringify (syarat FCM)
 */
async function sendToToken(token, title, body, data = {}) {
  const stringifiedData = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, String(v)])
  );

  const message = {
    token,
    notification: { title, body },
    data: stringifiedData,
    android: {
      priority: 'high',
      notification: { sound: 'default' },
    },
    apns: {
      payload: { aps: { sound: 'default' } },
    },
  };

  return messaging.send(message);
}

/**
 * Kirim push notification ke beberapa token sekaligus.
 * @param {string[]} tokens
 */
async function sendToTokens(tokens, title, body, data = {}) {
  const stringifiedData = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, String(v)])
  );

  const message = {
    tokens,
    notification: { title, body },
    data: stringifiedData,
    android: {
      priority: 'high',
      notification: { sound: 'default' },
    },
    apns: {
      payload: { aps: { sound: 'default' } },
    },
  };

  return messaging.sendEachForMulticast(message);
}

/**
 * Ambil fcm_token dari tabel users berdasarkan user_id, lalu kirim push.
 */
async function sendToUser(userId, title, body, data = {}) {
  const [rows] = await db.query('SELECT fcm_token FROM users WHERE id = ?', [userId]);
  if (!rows.length || !rows[0].fcm_token) {
    throw new Error('User tidak ditemukan atau belum memiliki fcm_token');
  }
  return sendToToken(rows[0].fcm_token, title, body, data);
}

/**
 * Ambil fcm_token lewat relasi pasien -> users, lalu kirim push.
 */
async function sendToPasien(pasienId, title, body, data = {}) {
  const [rows] = await db.query(
    `SELECT u.fcm_token
     FROM pasien p
     JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`,
    [pasienId]
  );
  if (!rows.length || !rows[0].fcm_token) {
    throw new Error('Pasien tidak ditemukan atau belum memiliki fcm_token');
  }
  return sendToToken(rows[0].fcm_token, title, body, data);
}

module.exports = { sendToToken, sendToTokens, sendToUser, sendToPasien };
