const Notification = require('../models/Notification');
const User = require('../../auth/models/User');
const Student = require('../../students/models/Student');
const Role = require('../../rbac/models/Role');
const { sendPush } = require('./pushService');

const asId = (v) => (v && v._id ? v._id : v);

// Saves one inbox entry per user, then sends the phone push. Never throws.
const deliver = async (userIds, { title, message, type, action_url, reference_id }) => {
  const ids = [...new Set(userIds.filter(Boolean).map(String))];
  if (!ids.length) return 0;

  const docs = ids.map((user_id) => ({ user_id, title, message, type, action_url, reference_id }));
  await Notification.insertMany(docs, { ordered: false });
  sendPush(ids, { title, message, type, action_url, reference_id });
  return ids.length;
};

// One user. Returns true if sent, false if skipped (duplicate dedupe_key) or failed.
exports.sendToUser = async (userId, { title, message, type, action_url, reference_id, dedupe_key }) => {
  try {
    if (!userId) return false;
    await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      action_url,
      reference_id,
      dedupe_key,
    });
    sendPush([String(userId)], { title, message, type, action_url, reference_id });
    return true;
  } catch (error) {
    if (error.code !== 11000) console.error('[Notification Error]:', error.message);
    return false;
  }
};

// A list of user ids
exports.sendToUsers = async (userIds, payload) => {
  try {
    return await deliver(userIds, payload);
  } catch (error) {
    console.error('[Notification Users Error]:', error.message);
    return 0;
  }
};

exports.sendToBatch = async (batchId, payload) => {
  try {
    const students = await Student.find({ batch_id: asId(batchId) }).select('user_id');
    const count = await deliver(students.map((s) => s.user_id), payload);
    if (count) console.log(`Sent ${count} batch notifications`);
    return count;
  } catch (error) {
    console.error('[Notification Batch Error]:', error.message);
    return 0;
  }
};

exports.broadcast = async ({ title, message, type, action_url, reference_id, target_role = 'student' }) => {
  try {
    const roleDoc = await Role.findOne({ name: target_role });
    if (!roleDoc) {
      console.error(`[Notification Broadcast Error]: Role '${target_role}' not found in DB`);
      return 0;
    }
    const users = await User.find({ role: roleDoc._id }).select('_id');
    const count = await deliver(users.map((u) => u._id), { title, message, type, action_url, reference_id });
    if (count) console.log(`Sent ${count} broadcast notifications to ${target_role}s`);
    return count;
  } catch (error) {
    console.error('[Notification Broadcast Error]:', error.message);
    return 0;
  }
};

// Notice-style audience: { targetType: 'all' | 'course' | 'batch', targetCourse, targetBatch }
exports.sendToAudience = async ({ targetType, targetCourse, targetBatch }, payload) => {
  if (targetType === 'batch' && targetBatch) return exports.sendToBatch(targetBatch, payload);

  if (targetType === 'course' && targetCourse) {
    try {
      const students = await Student.find({ course_id: asId(targetCourse) }).select('user_id');
      return await deliver(students.map((s) => s.user_id), payload);
    } catch (error) {
      console.error('[Notification Course Error]:', error.message);
      return 0;
    }
  }
  return exports.broadcast({ ...payload, target_role: 'student' });
};