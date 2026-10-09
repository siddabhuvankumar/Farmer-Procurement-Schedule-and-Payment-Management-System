const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type:String, required: true, unique: true, index: true,maxlength: 10},
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: [
        'super_admin',
        'admin',
        'procurement_officer',
        'reporting_officer',
        'weighing_officer',
        'grade_officer',
        'payment_officer',
        'farmer'
      ],
      default: 'farmer',
      index: true,
    },
    // organization linkage
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
    // farmer-only
    village: String,
    district: String,
    state: String,
    landSize: Number, // in acres
    // officer/admin linkage
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
