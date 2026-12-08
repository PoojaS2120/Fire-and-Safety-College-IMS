const Notification = require('../models/Notification');
const User = require('../../auth/models/User');
const Student = require('../../students/models/Student');
const Role = require('../../rbac/models/Role'); // 👈 ADDED: Import the Role model

// 1. Send to a single user
exports.sendToUser = async (userId, { title, message, type, action_url, reference_id }) => {
  try {
    if (!userId) return;
    await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      action_url,
      reference_id,
    });
  } catch (error) {
    console.error('[Notification Error]:', error.message);
  }
};

// 2. Send to all students in a specific batch
exports.sendToBatch = async (batchId, { title, message, type, action_url, reference_id }) => {
  try {
    // Find all students in this batch
    const students = await Student.find({ batch_id: batchId }).select('user_id');
    const userIds = students.map((s) => s.user_id).filter((id) => id);

    if (userIds.length === 0) return;

    const notifications = userIds.map((userId) => ({
      user_id: userId,
      title,
      message,
      type,
      action_url,
      reference_id,
    }));

    await Notification.insertMany(notifications);
    console.log(`✅ Sent ${notifications.length} batch notifications`);
  } catch (error) {
    console.error('[Notification Batch Error]:', error.message);
  }
};

// 3. Broadcast to everyone (or a specific role like 'student')
exports.broadcast = async ({ title, message, type, action_url, target_role = 'student' }) => {
  try {
    // ✅ FIX: Find the Role ID first because User.role stores an ObjectId
    const roleDoc = await Role.findOne({ name: target_role });
    
    if (!roleDoc) {
      console.error(`[Notification Broadcast Error]: Role '${target_role}' not found in DB`);
      return;
    }

    // Now search users using the Role's ObjectId
    const users = await User.find({ role: roleDoc._id }).select('_id');
    
    if (users.length === 0) {
      console.log(`[Notification Broadcast]: No users found for role '${target_role}'`);
      return;
    }

    const notifications = users.map((user) => ({
      user_id: user._id,
      title,
      message,
      type,
      action_url,
    }));

    await Notification.insertMany(notifications);
    console.log(`✅ Sent ${notifications.length} broadcast notifications to ${target_role}s`);
  } catch (error) {
    console.error('[Notification Broadcast Error]:', error.message);
  }
};