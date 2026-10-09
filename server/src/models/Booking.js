const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, index: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true, index: true },
    crop: { type: String, required: true },
    expectedQtyKg: { type: Number, required: true },
    status: {
      type: String,
      enum: ['waiting', 'processing', 'completed', 'cancelled', 'no_show'],
      default: 'waiting',
      index: true,
    },
    position: { type: Number, default: 0 },
    predictedWaitMin: { type: Number, default: 0 },
    bookedAt: { type: Date, default: Date.now },
    completedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
