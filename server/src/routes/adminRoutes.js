const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const Organization = require('../models/Organization');
const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');

// Super Admin: Create Organization
router.post('/organizations', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const orgData = req.body;
    const org = await Organization.create({
      ...orgData,
      createdBy: req.user._id
    });
    res.status(201).json({ organization: org });
  } catch (e) { next(e); }
});

// Super Admin: List all organizations
router.get('/organizations', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const orgs = await Organization.find();
    res.json({ organizations: orgs });
  } catch (e) { next(e); }
});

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

// Admin: Create Specialized Officer
router.post('/officers', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, phone, password, role, centreId } = req.body;

    // Valid specialized roles
    const validRoles = ['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid officer role' });
    }

    const officer = await User.create({
      name,
      phone,
      password, // Should be hashed in a real implementation
      role,
      organizationId: req.user.organizationId,
      centre: centreId
    });
    res.status(201).json({ officer });
  } catch (e) { next(e); }
});

module.exports = router;
