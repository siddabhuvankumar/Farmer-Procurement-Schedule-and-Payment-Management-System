const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    description: String,
    contactPerson: { type: String, required: true },
    phone: { type: String, required: true },
    email: String,
    address: String,
    district: { type: String, required: true },
    state: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'active', 'rejected'],
      default: 'pending',
    },
    blockMode: { type: String, enum: ['none', 'temporary', 'permanent'], default: 'none', index: true },
    blockExpiresAt: { type: Date, default: null },
    blockReason: { type: String, default: '' },
    blockedAt: { type: Date, default: null },
    unblockedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Organization', organizationSchema);

