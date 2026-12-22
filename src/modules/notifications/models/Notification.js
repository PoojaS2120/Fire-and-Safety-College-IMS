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
      enum: ['fee', 'exam', 'attendance', 'library', 'admission', 'notice', 'schedule', 'holiday', 'result', 'general'],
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
    // Stops the same message being sent twice (for example one fee reminder per day)
    dedupe_key: { type: String, default: undefined },
  },
  { timestamps: true }
);

notificationSchema.index(
  { user_id: 1, dedupe_key: 1 },
  { unique: true, partialFilterExpression: { dedupe_key: { $type: 'string' } } }
);

module.exports = mongoose.model('Notification', notificationSchema);