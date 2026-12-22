// Phone push alerts through Firebase Cloud Messaging (FCM).
// Push is OFF until one of these is set in .env, and the app keeps working without it:
//   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
//   FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}      (the JSON as one line)
// Also run: npm install firebase-admin
const fs = require('fs');
const path = require('path');
const DeviceToken = require('../models/DeviceToken');

let messaging; // undefined = not tried yet, null = disabled

const getMessaging = () => {
  if (messaging !== undefined) return messaging;
  messaging = null;

  const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!file && !json) return messaging;

  try {
    const { initializeApp, cert, getApps, getApp } = require('firebase-admin/app');
    const { getMessaging } = require('firebase-admin/messaging');
    const account = json ? JSON.parse(json) : JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
    const app = getApps().length ? getApp() : initializeApp({ credential: cert(account) });
    messaging = getMessaging(app);
    console.log('[Push] Firebase push is enabled');
  } catch (err) {
    console.error('[Push] Firebase push is disabled:', err.message);
  }
  return messaging;
};

const DEAD_TOKEN_ERRORS = [
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
];

// Never throws: a push problem must not break the action that caused it.
exports.sendPush = async (userIds, { title, message, type, action_url, reference_id }) => {
  try {
    const fcm = getMessaging();
    if (!fcm || !userIds?.length) return;

    const rows = await DeviceToken.find({ user_id: { $in: userIds } }).select('token').lean();
    const tokens = rows.map((r) => r.token);

    // FCM data values must be strings
    const data = {
      type: String(type || 'general'),
      action_url: String(action_url || ''),
      reference_id: reference_id ? String(reference_id) : '',
    };

    for (let i = 0; i < tokens.length; i += 500) {
      const batch = tokens.slice(i, i + 500);
      const res = await fcm.sendEachForMulticast({
        tokens: batch,
        notification: { title, body: message },
        data,
        android: { priority: 'high' },
      });

      const dead = [];
      res.responses.forEach((r, idx) => {
        if (!r.success && DEAD_TOKEN_ERRORS.includes(r.error?.code)) dead.push(batch[idx]);
      });
      if (dead.length) await DeviceToken.deleteMany({ token: { $in: dead } });
    }
  } catch (err) {
    console.error('[Push Error]:', err.message);
  }
};
