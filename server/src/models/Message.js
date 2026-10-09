const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // null for group chat
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre' },
    conversationId: { type: String, required: true, index: true },
    message: { type: String, required: true },
    messageType: {
      type: String,
      enum: ['TEXT', 'ANNOUNCEMENT', 'SYSTEM'],
      default: 'TEXT'
    },
    isRead: { type: Boolean, default: false },
    readAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
