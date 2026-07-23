const { sendToToken, sendToTokens, sendToUser, sendToPasien } = require('../utils/fcm');

// POST /api/fcm/send
// Body (pilih salah satu cara target):
//   { "token": "xxx", "title": "...", "body": "...", "data": {...} }
//   { "tokens": ["xxx", "yyy"], "title": "...", "body": "...", "data": {...} }
//   { "user_id": 1, "title": "...", "body": "...", "data": {...} }
//   { "pasien_id": 1, "title": "...", "body": "...", "data": {...} }
async function send(req, res) {
  try {
    const { token, tokens, user_id, pasien_id, title, body, data } = req.body;

    if (!title || !body) {
      return res.status(400).json({ success: false, message: 'title dan body wajib diisi' });
    }

    let result;

    if (token) {
      result = await sendToToken(token, title, body, data || {});
      return res.json({ success: true, message: 'Notifikasi berhasil dikirim', messageId: result });
    }

    if (Array.isArray(tokens) && tokens.length) {
      result = await sendToTokens(tokens, title, body, data || {});
      return res.json({
        success: true,
        message: 'Notifikasi berhasil dikirim',
        successCount: result.successCount,
        failureCount: result.failureCount,
        responses: result.responses,
      });
    }

    if (user_id) {
      result = await sendToUser(user_id, title, body, data || {});
      return res.json({ success: true, message: 'Notifikasi berhasil dikirim', messageId: result });
    }

    if (pasien_id) {
      result = await sendToPasien(pasien_id, title, body, data || {});
      return res.json({ success: true, message: 'Notifikasi berhasil dikirim', messageId: result });
    }

    return res.status(400).json({
      success: false,
      message: 'Wajib mengisi salah satu: token, tokens, user_id, atau pasien_id',
    });
  } catch (err) {
    console.error('FCM send error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { send };
