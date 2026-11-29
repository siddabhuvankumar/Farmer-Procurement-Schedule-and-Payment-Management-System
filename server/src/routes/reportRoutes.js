const router = require('express').Router();
const Booking = require('../models/Booking');
const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');
const Slot = require('../models/Slot');
const ProcurementCentre = require('../models/ProcurementCentre');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Organization = require('../models/Organization');
const Report = require('../models/Report');
const { requireAuth, requireRole } = require('../middleware/auth');

function validDate(v) { return !v || /^\d{4}-\d{2}-\d{2}$/.test(v); }
function dateFilter(from, to) {
  const f = {};
  if (from || to) { f.$gte = from ? new Date(`${from}T00:00:00.000+05:30`) : new Date('2000-01-01T00:00:00.000Z'); f.$lt = to ? new Date(new Date(`${to}T00:00:00.000+05:30`).getTime() + 86400000) : new Date('2100-01-01T00:00:00.000Z'); }
  return f;
}
router.get('/summary', requireAuth, requireRole('admin', 'super_admin'), async (req, res, next) => {
  try {
    const { from, to, centreId, crop, organizationId } = req.query;
    if (!validDate(from) || !validDate(to)) return res.status(400).json({ error: 'Dates must use YYYY-MM-DD.' });
    if (from && to && from > to) return res.status(400).json({ error: 'Start date must be before end date.' });
    let allowedCentreIds = null;
    let selectedOrganizationId = null;
    if (req.user.role === 'admin') {
      if (!req.user.organizationId) return res.status(403).json({ error: 'Organization is not assigned.' });
      selectedOrganizationId = req.user.organizationId;
      allowedCentreIds = (await ProcurementCentre.find({ organizationId: req.user.organizationId }).distinct('_id'));
    } else if (organizationId) {
      const organization = await Organization.findById(organizationId).select('_id');
      if (!organization) return res.status(404).json({ error: 'Organization not found.' });
      selectedOrganizationId = organization._id;
      allowedCentreIds = await ProcurementCentre.find({ organizationId: selectedOrganizationId }).distinct('_id');
    }
    if (centreId && allowedCentreIds && !allowedCentreIds.some(id => String(id) === String(centreId))) return res.status(403).json({ error: 'Centre is outside your organization.' });
    const centreFilter = centreId ? centreId : (allowedCentreIds ? { $in: allowedCentreIds } : undefined);
    const dateRange = dateFilter(from, to);
    const bookingFilter = { ...(centreFilter ? { centre: centreFilter } : {}), ...(Object.keys(dateRange).length ? { createdAt: dateRange } : {}), ...(crop ? { crop } : {}) };
    const procFilter = { ...(centreFilter ? { centre: centreFilter } : {}), ...(Object.keys(dateRange).length ? { createdAt: dateRange } : {}), ...(crop ? { crop } : {}) };
    const payFilter = { ...(centreFilter ? { centreId: centreFilter } : {}), ...(Object.keys(dateRange).length ? { createdAt: dateRange } : {}) };
    const [bookings, procurements, payments, centres, officers, farmerCount, auditEntries] = await Promise.all([
      Booking.find(bookingFilter).select('status crop expectedQtyKg centre'),
      Procurement.find(procFilter).select('status crop actualWeight procurementAmount centre farmer weightRecordedBy qualityGrade qualityResult'),
      Payment.find(payFilter).select('amount status centreId farmerId processedBy'),
      ProcurementCentre.find(centreFilter ? { _id: centreFilter } : (allowedCentreIds ? { _id: { $in: allowedCentreIds } } : {})).select('name code organizationId'),
      User.find({ ...(centreFilter ? { centre: centreFilter } : (allowedCentreIds ? { centre: { $in: allowedCentreIds } } : {})), role: { $in: ['procurement_officer','reporting_officer','weighing_officer','grade_officer','payment_officer'] } }).select('name role centre'),
      Booking.distinct('farmer', centreFilter ? { centre: centreFilter } : {}),
      AuditLog.find({ ...(centreFilter ? { centreId: centreFilter } : (allowedCentreIds ? { centreId: { $in: allowedCentreIds } } : {})), ...(Object.keys(dateRange).length ? { createdAt: dateRange } : {}) }).select('actorId actorName actorRole').lean()
    ]);
    const sum = (items, key) => items.reduce((n, x) => n + (Number(x[key]) || 0), 0);
    const byCrop = {};
    procurements.forEach(p => { const key = p.crop || 'Unknown'; byCrop[key] ||= { crop: key, transactions: 0, actualWeightKg: 0, accepted: 0, rejected: 0 }; byCrop[key].transactions++; byCrop[key].actualWeightKg += Number(p.actualWeight) || 0; if (p.qualityResult === 'ACCEPTED') byCrop[key].accepted++; if (p.qualityResult === 'REJECTED') byCrop[key].rejected++; });
    const byCentre = centres.map(c => { const bs = bookings.filter(b => String(b.centre) === String(c._id)); const ps = procurements.filter(p => String(p.centre) === String(c._id)); return { centreId: c._id, centreName: c.name, bookings: bs.length, actualWeightKg: ps.reduce((n,p)=>n+(Number(p.actualWeight)||0),0), completed: ps.filter(p=>['PAID','PROCUREMENT_COMPLETED'].includes(p.status)).length }; });
    const officerActivity = officers.map(o => ({ officerId: o._id, name: o.name, role: o.role, centre: o.centre, actions: auditEntries.filter(entry => String(entry.actorId) === String(o._id)).length }));
    const organizations = req.user.role === 'super_admin' ? await Organization.find({ status: 'active' }).select('name code').sort({ name: 1 }).lean() : [];
    res.json({ organizations, centres, filters: { from: from || null, to: to || null, centreId: centreId || null, organizationId: selectedOrganizationId || null, crop: crop || null }, summary: { totalFarmers: farmerCount.length, totalBookings: bookings.length, booked: bookings.filter(b=>b.status==='booked').length, reported: bookings.filter(b=>b.status==='waiting').length, completedBookings: bookings.filter(b=>b.status==='completed').length, cancelled: bookings.filter(b=>b.status==='cancelled').length, expectedQuantityKg: sum(bookings,'expectedQtyKg'), procurementRecords: procurements.length, actualWeightKg: sum(procurements,'actualWeight'), accepted: procurements.filter(p=>p.qualityResult==='ACCEPTED').length, rejected: procurements.filter(p=>p.qualityResult==='REJECTED').length, totalPaid: payments.filter(p=>p.status==='PAID').reduce((n,p)=>n+(Number(p.amount)||0),0), pendingPayments: payments.filter(p=>['PENDING','PROCESSING'].includes(p.status)).length, failedPayments: payments.filter(p=>p.status==='FAILED').length }, byCrop: Object.values(byCrop), byCentre, officerActivity });
  } catch (error) { next(error); }
});


// Persist an organization-scoped report snapshot for later history and audit.
router.post('/generate', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { reportType = 'PROCUREMENT', title, from, to, centreId, summary } = req.body || {};
    if (!title || !summary || !req.user.organizationId) return res.status(400).json({ error: 'Report title, summary and organization are required.' });
    if (centreId) {
      const centre = await ProcurementCentre.findOne({ _id: centreId, organizationId: req.user.organizationId }).select('_id');
      if (!centre) return res.status(403).json({ error: 'Centre is outside your organization.' });
    }
    const report = await Report.create({ organizationId: req.user.organizationId, centreId: centreId || undefined, reportType, reportDate: new Date(), title: String(title).slice(0, 160), summary, createdBy: req.user._id, status: 'GENERATED' });
    res.status(201).json({ report });
  } catch (e) { next(e); }
});

router.get('/history', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const filter = { organizationId: req.user.organizationId };
    if (req.query.centreId) filter.centreId = req.query.centreId;
    if (req.query.from || req.query.to) filter.reportDate = dateFilter(req.query.from, req.query.to);
    const reports = await Report.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 50, 100)).populate('createdBy', 'name').populate('centreId', 'name').lean();
    res.json({ reports });
  } catch (e) { next(e); }
});

module.exports = router;
