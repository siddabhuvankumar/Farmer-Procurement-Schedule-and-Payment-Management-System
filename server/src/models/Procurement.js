const mongoose = require('mongoose');

const procurementSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true, index: true },
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', required: true, index: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    crop: { type: String, required: true },
    actualWeight: { type: Number },
    weightRecordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    weightRecordedAt: Date,
    qualityGrade: { type: String },
    moisture: Number,
    qualityResult: { type: String, enum: ['ACCEPTED', 'REJECTED'] },
    qualityRemarks: String,
    qualityCheckedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    qualityCheckedAt: Date,
    ratePerUnit: Number,
    procurementAmount: Number,
    status: {
      type: String,
      enum: ['WAITING', 'WEIGHING', 'WEIGHING_COMPLETED', 'GRADE_CHECKING', 'GRADE_COMPLETED', 'PROCUREMENT_COMPLETED', 'PAYMENT_PENDING', 'PAYMENT_PROCESSING', 'PAID', 'REJECTED'],
      default: 'WAITING',
      index: true,
    },
    completedAt: Date,

  },
  { timestamps: true }
);

module.exports = mongoose.model('Procurement', procurementSchema);
