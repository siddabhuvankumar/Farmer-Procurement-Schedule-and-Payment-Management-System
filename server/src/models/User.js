const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type:String, required: true, unique: true, index: true, maxlength: 10},
    email: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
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
    status: {
      type: String,
      enum: ['pending', 'active', 'rejected'],
      default: function() {
        return this.role === 'admin' ? 'pending' : 'active';
      }
    },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
    village: String,
    district: String,
    state: String,
    landSize: Number,
    centre: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
