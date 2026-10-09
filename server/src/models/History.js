// Historical per-day summary used to train the AI model.
const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    dayOfWeek: { type: Number, required: true },         // 0=Sun
    month: { type: Number, required: true },             // 1-12
    farmers: { type: Number, required: true },
    totalQtyKg: { type: Number, required: true },
    avgProcessingMin: { type: Number, required: true },
    dominantCrop: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('History', historySchema);
