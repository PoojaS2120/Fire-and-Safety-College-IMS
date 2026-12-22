const Notification = require('../models/Notification');
const DeviceToken = require('../models/DeviceToken');

// GET /api/v1/notifications
exports.getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user_id: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50); // Fetch last 50

    const unreadCount = await Notification.countDocuments({
      user_id: req.user.id,
      is_read: false,
    });

    res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/notifications/:id/read
exports.markAsRead = async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user.id },
      { is_read: true }
    );
    res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (error) {
    next(error);
  }
};

// PUT /api/v1/notifications/read-all
exports.markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user_id: req.user.id, is_read: false },
      { is_read: true }
    );
    res.status(200).json({ success: true, message: 'All marked as read' });
  } catch (error) {
    next(error);
  }
};

// POST /notifications/device-token  { token, platform }
// The app calls this after login and whenever Firebase gives it a new token.
exports.registerDeviceToken = async (req, res, next) => {
  try {
    const { token, platform } = req.body || {};
    if (typeof token !== 'string' || token.length < 20 || token.length > 4096) {
      return res.status(400).json({ success: false, message: 'A valid device token is required' });
    }
    if (platform !== undefined && !['android', 'ios', 'web'].includes(platform)) {
      return res.status(400).json({ success: false, message: 'platform must be android, ios or web' });
    }

    await DeviceToken.findOneAndUpdate(
      { token },
      { user_id: req.user.id, platform: platform || 'android', last_seen: new Date() },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    res.status(200).json({ success: true, message: 'Device registered' });
  } catch (error) {
    next(error);
  }
};

// DELETE /notifications/device-token  { token }   (the app calls this on logout)
exports.removeDeviceToken = async (req, res, next) => {
  try {
    const { token } = req.body || {};
    if (typeof token !== 'string' || !token) {
      return res.status(400).json({ success: false, message: 'token is required' });
    }
    await DeviceToken.deleteOne({ token, user_id: req.user.id });
    res.status(200).json({ success: true, message: 'Device removed' });
  } catch (error) {
    next(error);
  }
};