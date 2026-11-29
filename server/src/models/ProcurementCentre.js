const mongoose = require('mongoose');

const procurementCentreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    address: String,
    contactPhone: String,
    district: { type: String, index: true },
    state: String,
    cropsAccepted: { type: [{ type: String, trim: true }], default: [], set: values => (Array.isArray(values) ? values : [values]).flatMap(value => String(value || '').split(',')).map(value => value.trim()).filter(Boolean) }, // always store one crop per array element
    dailyCapacity: { type: Number, default: 100 }, // farmers per day
    slotDurationMin: { type: Number, default: 60 }, // 1 hour slots
    openTime: { type: String, default: '08:00' }, // 24h
    closeTime: { type: String, default: '17:00' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

procurementCentreSchema.pre('validate', function normalizeAcceptedCrops(next) {
  this.cropsAccepted = (this.cropsAccepted || []).flatMap(value => String(value || '').split(',')).map(value => value.trim()).filter(Boolean);
  next();
});

module.exports = mongoose.model('ProcurementCentre', procurementCentreSchema);
