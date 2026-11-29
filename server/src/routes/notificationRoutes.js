const router = require('express').Router();
const Notification = require('../models/Notification');
const { requireAuth, requireRole } = require('../middleware/auth');
router.use(requireAuth);
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const filter = { userId: req.user._id };
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(`${req.query.from}T00:00:00.000+05:30`);
      if (req.query.to) filter.createdAt.$lt = new Date(new Date(`${req.query.to}T00:00:00.000+05:30`).getTime() + 86400000);
    }
    if (req.query.centreId) filter.centreId = req.query.centreId;
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(limit);
    res.json({ notifications });
  } catch (error) { next(error); }
});
// Super Admin receives organization-governance events only, never farmer/officer procurement events.
router.get('/oversight', requireRole('super_admin'), async (req, res, next) => {
  try {
    const filter = { type: { $in: ['ORG_REGISTERED', 'ORG_APPROVED', 'ORG_REJECTED', 'CENTRE_CREATED', 'OFFICER_CREATED'] } };
    if (req.query.organizationId) filter.organizationId = req.query.organizationId;
    if (req.query.centreId) filter.centreId = req.query.centreId;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(`${req.query.from}T00:00:00.000+05:30`);
      if (req.query.to) filter.createdAt.$lt = new Date(new Date(`${req.query.to}T00:00:00.000+05:30`).getTime() + 86400000);
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(limit).populate('userId', 'name role').lean();
    res.json({ notifications });
  } catch (error) { next(error); }
});
router.get('/unread-count', async (req, res, next) => {
  try { res.json({ count: await Notification.countDocuments({ userId: req.user._id, isRead: false }) }); }
  catch (error) { next(error); }
});
router.patch('/read-all', async (req, res, next) => {
  try { const result = await Notification.updateMany({ userId: req.user._id, isRead: false }, { $set: { isRead: true, readAt: new Date() } }); res.json({ modifiedCount: result.modifiedCount }); }
  catch (error) { next(error); }
});
router.patch('/:id/read', async (req, res, next) => {
  try { const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { $set: { isRead: true, readAt: new Date() } }, { new: true }); if (!notification) return res.status(404).json({ error: 'Notification not found.' }); res.json({ notification }); }
  catch (error) { next(error); }
});
module.exports = router;

