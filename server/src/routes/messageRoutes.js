const router = require('express').Router();
const mongoose = require('mongoose');
const Message = require('../models/Message');
const ProcurementCentre = require('../models/ProcurementCentre');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));

// Organization-scoped announcement inbox. Admins can optionally target one centre.
router.get('/', async (req, res, next) => {
  try {
    if (!req.user.organizationId) return res.status(403).json({ error: 'Your account is not assigned to an organization.' });
    const filter = { organizationId: req.user.organizationId };
    if (req.query.centreId) {
      if (!mongoose.isValidObjectId(req.query.centreId)) return res.status(400).json({ error: 'Invalid centre ID.' });
      const centre = await ProcurementCentre.findOne({ _id: req.query.centreId, organizationId: req.user.organizationId }).select('_id');
      if (!centre) return res.status(403).json({ error: 'Centre is outside your organization.' });
      filter.centreId = centre._id;
    }
    const messages = await Message.find(filter).sort({ createdAt: -1 }).limit(100).populate('senderId', 'name role').lean();
    res.json({ messages });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    const centreId = req.body.centreId || null;
    if (!message) return res.status(400).json({ error: 'Message text is required.' });
    if (message.length > 2000) return res.status(400).json({ error: 'Message must be 2000 characters or fewer.' });
    if (!req.user.organizationId) return res.status(403).json({ error: 'Your account is not assigned to an organization.' });
    if (centreId && !await ProcurementCentre.exists({ _id: centreId, organizationId: req.user.organizationId })) return res.status(403).json({ error: 'Centre is outside your organization.' });
    const conversationId = `org:${req.user.organizationId}:centre:${centreId || 'all'}`;
    const saved = await Message.create({ senderId: req.user._id, organizationId: req.user.organizationId, centreId: centreId || undefined, conversationId, message, messageType: 'ANNOUNCEMENT' });
    const populated = await Message.findById(saved._id).populate('senderId', 'name role').lean();
    res.status(201).json({ message: populated });
  } catch (error) { next(error); }
});

module.exports = router;
