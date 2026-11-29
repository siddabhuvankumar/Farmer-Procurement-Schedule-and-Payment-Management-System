const router = require('express').Router();
const AuditLog = require('../models/AuditLog');
const ProcurementCentre = require('../models/ProcurementCentre');
const { requireAuth, requireRole } = require('../middleware/auth');
router.get('/', requireAuth, requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'admin') { if (!req.user.organizationId) return res.status(403).json({ error: 'Organization is not assigned.' }); filter.organizationId = req.user.organizationId; }
    if (req.user.role === 'super_admin' && req.query.organizationId) filter.organizationId = req.query.organizationId;
    if (req.query.centreId) { const centre = await ProcurementCentre.findOne({ _id: req.query.centreId, ...(req.user.role === 'admin' ? { organizationId: req.user.organizationId } : (req.query.organizationId ? { organizationId: req.query.organizationId } : {})) }).select('_id'); if (!centre) return res.status(403).json({ error: 'Centre is outside your organization.' }); filter.centreId = centre._id; }
    if (req.query.from || req.query.to) { filter.createdAt = {}; if (req.query.from) filter.createdAt.$gte = new Date(`${req.query.from}T00:00:00.000+05:30`); if (req.query.to) filter.createdAt.$lt = new Date(new Date(`${req.query.to}T00:00:00.000+05:30`).getTime() + 86400000); }
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 100, 500)).populate('organizationId', 'name').lean(); res.json({ logs: logs.map(log => ({ ...log, organizationName: log.organizationId?.name || null })) });
  } catch (error) { next(error); }
});
module.exports = router;
