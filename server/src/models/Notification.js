const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
    centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', index: true },
    type: {
      type: String,
      enum: [
        'BOOKING_CONFIRMED',
        'BOOKING_REMINDER',
        'BOOKING_CANCELLED',
        'BOOKING_RESCHEDULED',
        'BOOKING_ACTION_REQUIRED',
        'AUTO_CANCELLED',
        'REPORTING_REMINDER',
        'TOKEN_GENERATED',
        'QUEUE_UPDATE',
        'PROCUREMENT_UPDATE',
        'PAYMENT_UPDATE',
        'ADMIN_ANNOUNCEMENT',
        'ORG_REGISTERED',
        'ORG_APPROVED',
        'ORG_REJECTED',
        'CENTRE_CREATED',
        'OFFICER_CREATED',
        'CENTRE_UPDATED',
        'ORG_BLOCKED',
        'ORG_UNBLOCKED'
      ],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedEntityType: String,
    relatedEntityId: mongoose.Schema.Types.ObjectId,
    isRead: { type: Boolean, default: false, index: true },
    readAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
