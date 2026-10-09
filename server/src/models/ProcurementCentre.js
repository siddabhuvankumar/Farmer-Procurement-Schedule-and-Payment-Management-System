const mongoose = require('mongoose');

const procurementCentreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true, index: true },
    address: String,
    district: { type: String, index: true },
    state: String,
    cropsAccepted: [{ type: String }], // e.g. ['Wheat','Paddy','Maize']
    dailyCapacity: { type: Number, default: 100 }, // farmers per day
    slotDurationMin: { type: Number, default: 60 }, // 1 hour slots
    openTime: { type: String, default: '08:00' }, // 24h
    closeTime: { type: String, default: '17:00' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProcurementCentre', procurementCentreSchema);
