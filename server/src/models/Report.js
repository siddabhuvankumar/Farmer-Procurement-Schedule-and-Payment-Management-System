const mongoose = require('mongoose');

const adminReportSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre' },
    reportType: {
      type: String,
      enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CENTRE', 'CROP_WISE', 'ATTENDANCE', 'PROCUREMENT', 'PAYMENT', 'OFFICER_ACTIVITY'],
      required: true
    },
    reportDate: { type: Date, required: true, index: true },
    title: { type: String, required: true },
    summary: { type: mongoose.Schema.Types.Mixed, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['DRAFT', 'GENERATED', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT'
    },
    publishedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', adminReportSchema);
