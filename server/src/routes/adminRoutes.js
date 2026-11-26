const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const Organization = require('../models/Organization');
const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');

// --- SUPER ADMIN ONLY ROUTES ---

// Super Admin: List all organizations (for approval and management)
router.get('/organizations', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const orgs = await Organization.find();
    res.json({ organizations: orgs });
  } catch (e) { next(e); }
});

// Super Admin: Update Organization Status (Approve/Reject)
router.patch('/organizations/:id/status', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const org = await Organization.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    // Also update the Admin user associated with this organization
    if (status === 'active') {
      await User.findOneAndUpdate({ organizationId: org._id }, { status: 'active' });
    }

    res.json({ organization: org });
  } catch (e) { next(e); }
});

// Super Admin: Delete Organization
router.delete('/organizations/:id', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    await Organization.findByIdAndDelete(req.params.id);
    // Note: In production, you'd also delete associated centres and users
    res.json({ message: 'Organization deleted successfully' });
  } catch (e) { next(e); }
});

// --- ADMIN ONLY ROUTES ---

// Admin: Create Procurement Centre
router.post('/centres', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const centreData = req.body;
    const centre = await ProcurementCentre.create({
      ...centreData,
      createdBy: req.user._id
    });
    res.status(201).json({ centre });
  } catch (e) { next(e); }
});

// Admin: List centres for their organization
router.get('/centres', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const centres = await ProcurementCentre.find({ organizationId: req.user.organizationId });
    res.json({ centres });
  } catch (e) { next(e); }
});

// Admin: Create Specialized Officer
router.post('/officers', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, phone, password, role, centreId } = req.body;
    const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
    if (!validRoles.includes(role)) return res.status(400).json({ error: 'Invalid officer role' });

    const bcrypt = require('bcryptjs');
    const hashed_password = await bcrypt.hash(password, 10);

    const officer = await User.create({
      name, phone, password: hashed_password, role,
      organizationId: req.user.organizationId,
      centre: centreId
    });
    res.status(201).json({ officer });
  } catch (e) { next(e); }
});

// Admin: List all officers for organization
router.get('/officers', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const officers = await User.find({ organizationId: req.user.organizationId }).populate('centre');
    res.json({ officers });
  } catch (e) { next(e); }
});

// Admin: Delete Officer
router.delete('/officers/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const officer = await User.findByIdAndDelete(req.params.id);
    if (!officer) return res.status(404).json({ error: 'Officer not found' });
    res.json({ message: 'Officer deleted successfully' });
  } catch (e) { next(e); }
});

// Admin: List reports
router.get('/reports', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const Report = require('../models/Report');
    const reports = await Report.find({ organizationId: req.user.organizationId }).sort({ publishedAt: -1 });
    res.json({ reports });
  } catch (e) { next(e); }
});

module.exports = router;
