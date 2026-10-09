const mongoose = require('mongoose');

const bookingEventSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    procurementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Procurement' },
    eventType: {
      type: String,
      required: true,
      enum: [
        'BOOKING_CREATED',
        'ACKNOWLEDGEMENT_GENERATED',
        'REPORTING_REMINDER_SENT',
        'FARMER_REPORTED',
        'TOKEN_GENERATED',
        'FARMER_CALLED',
        'WEIGHING_STARTED',
        'WEIGHING_COMPLETED',
        'GRADE_CHECKING',
        'GRADE_COMPLETED',
        'PROCUREMENT_COMPLETED',
        'PAYMENT_INITIATED',
        'PAYMENT_COMPLETED',
        'BOOKING_CANCELLED',
        'AUTO_CANCELLED'
      ],
      index: true
    },
    description: String,
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    performedByRole: String,
    previousStatus: String,
    newStatus: String,
    metadata: Object,
  },
  { timestamps: true }
);

module.exports = mongoose.model('BookingEvent', bookingEventSchema);
