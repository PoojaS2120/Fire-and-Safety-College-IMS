const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // Fast lookups for a specific user's notifications
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['fee', 'exam', 'attendance', 'library', 'admission', 'notice', 'schedule', 'general'],
      default: 'general',
    },
    action_url: {
      type: String,
      default: null, // e.g., "/fees", "/notices"
    },
    is_read: {
      type: Boolean,
      default: false,
    },
    reference_id: {
      type: mongoose.Schema.Types.ObjectId,
      default: null, // e.g., Payment ID, Notice ID
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);