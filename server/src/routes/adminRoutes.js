const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const Organization = require('../models/Organization');
const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const { notifyOrganizationAdmins, notifySuperAdmins } = require('../services/notifications');
const mongoose = require('mongoose');
const normalizeCrops = value => (Array.isArray(value) ? value : [value]).flatMap(item => String(item || '').split(',')).map(item => item.trim()).filter(Boolean);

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

    await notifySuperAdmins({ type: status === 'active' ? 'ORG_APPROVED' : 'ORG_REJECTED', title: status === 'active' ? 'Organization approved' : 'Organization rejected', message: `${org.name} was ${status === 'active' ? 'approved' : 'rejected'}.`, relatedEntityType: 'Organization', relatedEntityId: org._id, organizationId: org._id });
    res.json({ organization: org });
  } catch (e) { next(e); }
});


// Super Admin: temporary (7 days) or permanent organization block.
router.patch('/organizations/:id/block', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { mode, reason = '' } = req.body;
    if (!['temporary', 'permanent'].includes(mode)) return res.status(400).json({ error: 'Block mode must be temporary or permanent.' });
    const org = await Organization.findById(req.params.id);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });
    org.blockMode = mode;
    org.blockedAt = new Date();
    org.blockExpiresAt = mode === 'temporary' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) : null;
    org.blockReason = String(reason).trim();
    await org.save();
    await notifySuperAdmins({ type: 'ORG_BLOCKED', title: 'Organization blocked', message: `${org.name} was ${mode === 'temporary' ? 'temporarily blocked for 7 days' : 'permanently blocked'}.`, relatedEntityType: 'Organization', relatedEntityId: org._id, organizationId: org._id });
    res.json({ organization: org });
  } catch (e) { next(e); }
});

router.patch('/organizations/:id/unblock', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const org = await Organization.findByIdAndUpdate(req.params.id, { $set: { blockMode: 'none', blockExpiresAt: null, blockReason: '', unblockedAt: new Date() } }, { new: true });
    if (!org) return res.status(404).json({ error: 'Organization not found.' });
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
      cropsAccepted: normalizeCrops(centreData.cropsAccepted),
      organizationId: req.user.organizationId,
      createdBy: req.user._id
    });
    await notifyOrganizationAdmins(req.user.organizationId, { type: 'CENTRE_CREATED', title: 'Procurement centre created', message: `${centre.name} was added to your organization.`, relatedEntityType: 'Centre', relatedEntityId: centre._id });
    await notifySuperAdmins({ type: 'CENTRE_CREATED', title: 'New procurement centre', message: `${centre.name} was created in an organization.`, relatedEntityType: 'Centre', relatedEntityId: centre._id, organizationId: req.user.organizationId });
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


// Admin: edit a centre belonging to the current organization.
router.patch('/centres/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const allowed = ['name', 'code', 'district', 'state', 'address', 'contactPhone', 'dailyCapacity', 'slotDurationMin', 'openTime', 'closeTime', 'active'];
    const update = {};
    for (const key of allowed) if (req.body[key] !== undefined) update[key] = req.body[key];
    if (req.body.cropsAccepted !== undefined) update.cropsAccepted = normalizeCrops(req.body.cropsAccepted);
    if (update.dailyCapacity !== undefined && (!Number.isFinite(Number(update.dailyCapacity)) || Number(update.dailyCapacity) < 1)) return res.status(400).json({ error: 'Daily capacity must be at least 1.' });
    const centre = await ProcurementCentre.findOneAndUpdate({ _id: req.params.id, organizationId: req.user.organizationId }, { $set: update }, { new: true, runValidators: true });
    if (!centre) return res.status(404).json({ error: 'Centre not found in your organization.' });
    res.json({ centre });
  } catch (e) { next(e); }
});

// Admin: Create Specialized Officer
// router.post('/officers', requireAuth, requireRole('admin'), async (req, res, next) => {
//   try {
//     const { name, email, phone, password, role, centreId } = req.body;
//     const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
//     if (!validRoles.includes(role)) return res.status(400).json({ error: 'Invalid officer role' });

//     const centre = await ProcurementCentre.findOne({ _id: centreId, organizationId: req.user.organizationId });
//     if (!centre) return res.status(400).json({ error: 'Select a centre belonging to your organization.' });

//     if (email && await User.findOne({ email: String(email).trim().toLowerCase() })) return res.status(409).json({ error: 'This email address is already in use.' });
//     const bcrypt = require('bcryptjs');
//     const hashed_password = await bcrypt.hash(password, 10);

//     const officer = await User.create({
//       name, email: email ? String(email).trim().toLowerCase() : undefined, phone, password: hashed_password, role,
//       organizationId: req.user.organizationId,
//       centre: centreId
//     });
//     await notifyOrganizationAdmins(req.user.organizationId, { type: 'OFFICER_CREATED', title: 'Officer account created', message: `${name} was added as ${role.replaceAll('_', ' ')}.`, relatedEntityType: 'User', relatedEntityId: officer._id, centreId: centreId });
//     await notifySuperAdmins({ type: 'OFFICER_CREATED', title: 'New organization officer', message: `A ${role.replaceAll('_', ' ')} account was created for an organization.`, relatedEntityType: 'User', relatedEntityId: officer._id, organizationId: req.user.organizationId, centreId: centreId });
//     res.status(201).json({ officer });
//   } catch (e) { next(e); }
// });
// Admin: Create Specialized Officer
router.post('/officers', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, email, phone, password, role, centreId } = req.body;
    const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
    if (!validRoles.includes(role)) return res.status(400).json({ error: 'Invalid officer role' });

    const centre = await ProcurementCentre.findOne({ _id: centreId, organizationId: req.user.organizationId });
    if (!centre) return res.status(400).json({ error: 'Select a centre belonging to your organization.' });

    if (email && await User.findOne({ email: String(email).trim().toLowerCase() }))
      return res.status(409).json({ error: 'This email address is already in use.' });

    const bcrypt = require('bcryptjs');
    const hashed_password = await bcrypt.hash(password, 10);

    const officer = await User.create({
      name,
      email: email ? String(email).trim().toLowerCase() : undefined,
      phone,
      password: hashed_password,
      role,
      organizationId: req.user.organizationId,
      centre: centreId
    });

    // Notifications must NOT break the main flow.
    try {
      await notifyOrganizationAdmins(req.user.organizationId, { /* ... */ });
    } catch (notifyErr) {
      console.error('notifyOrganizationAdmins failed:', notifyErr);
    }
    try {
      await notifySuperAdmins({ /* ... */ });
    } catch (notifyErr) {
      console.error('notifySuperAdmins failed:', notifyErr);
    }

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


// Admin: update an officer within the current organization.
router.patch('/officers/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
    const officer = await User.findOne({ _id: req.params.id, organizationId: req.user.organizationId, role: { $in: validRoles } });
    if (!officer) return res.status(404).json({ error: 'Officer not found in your organization.' });
    const { name, email, phone, role, centreId, status } = req.body;
    if (role && !validRoles.includes(role)) return res.status(400).json({ error: 'Invalid officer role.' });
    let centre = null;
    if (centreId) {
      centre = await ProcurementCentre.findOne({ _id: centreId, organizationId: req.user.organizationId });
      if (!centre) return res.status(400).json({ error: 'Select a centre belonging to your organization.' });
    }
    if (phone && await User.findOne({ phone, _id: { $ne: officer._id } })) return res.status(409).json({ error: 'This phone number is already in use.' });
    if (email && await User.findOne({ email: String(email).trim().toLowerCase(), _id: { $ne: officer._id } })) return res.status(409).json({ error: 'This email address is already in use.' });
    if (status !== undefined && !['active', 'rejected'].includes(status)) return res.status(400).json({ error: 'Account status must be active or rejected.' });
    if (name !== undefined) officer.name = String(name).trim();
    if (phone !== undefined) officer.phone = String(phone).trim();
    if (email !== undefined) officer.email = String(email).trim() ? String(email).trim().toLowerCase() : undefined;
    if (role !== undefined) officer.role = role;
    if (status !== undefined) officer.status = status;
    if (centreId !== undefined) officer.centre = centre ? centre._id : null;
    await officer.save();
    res.json({ officer: await User.findById(officer._id).populate('centre') });
  } catch (e) { next(e); }
});

// Admin: Delete Officer
// router.delete('/officers/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
//   try {
//     const officer = await User.findOneAndDelete({ _id: req.params.id, organizationId: req.user.organizationId, role: { $ne: 'admin' } });
//     if (!officer) return res.status(404).json({ error: 'Officer not found' });
//     res.json({ message: 'Officer deleted successfully' });
//   } catch (e) { next(e); }
// });
router.delete('/officers/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
    const officer = await User.findOneAndDelete({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      role: { $in: validRoles }
    });
    if (!officer) return res.status(404).json({ error: 'Officer not found in your organization.' });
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
