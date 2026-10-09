const mongoose = require('mongoose');

const queueTokenSchema = new mongoose.Schema(
  {
    tokenNumber: { type: String, required: true, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true, index: true },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, index: true },
    reportingOfficerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedAt: { type: Date, default: Date.now },
    queuePosition: { type: Number, required: true },
    status: {
      type: String,
      enum: ['WAITING', 'CALLED', 'PROCESSING', 'COMPLETED', 'SKIPPED', 'CANCELLED'],
      default: 'WAITING',
      index: true,
    },
    calledAt: Date,
    processingStartedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('QueueToken', queueTokenSchema);
