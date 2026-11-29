const mongoose = require('mongoose');
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: String,
  actorRole: { type: String, index: true },
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
  centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementCentre', index: true },
  action: { type: String, required: true, index: true },
  method: String,
  route: String,
  entityType: String,
  entityId: String,
  statusCode: Number,
  ipAddress: String,
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
auditLogSchema.index({ organizationId: 1, createdAt: -1 });
auditLogSchema.index({ centreId: 1, createdAt: -1 });
module.exports = mongoose.model('AuditLog', auditLogSchema);
