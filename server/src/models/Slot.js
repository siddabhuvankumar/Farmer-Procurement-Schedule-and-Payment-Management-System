const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // "08:00"
    endTime: { type: String, required: true },   // "09:00"
    capacity: { type: Number, required: true },
    booked: { type: Number, default: 0 },
    status: { type: String, enum: ['open', 'full', 'closed'], default: 'open', index: true },
  },
  { timestamps: true }
);

slotSchema.index({ centre: 1, date: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);
