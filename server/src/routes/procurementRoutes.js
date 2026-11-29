const router = require('express').Router();
const Procurement = require('../models/Procurement');
const { requireAuth, requireRole } = require('../middleware/auth');

// Direct procurement creation was the legacy all-in-one workflow. It is disabled
// so weighing, quality approval and payment cannot be skipped.
router.post('/', requireAuth, requireRole('weighing_officer', 'grade_officer', 'payment_officer'), (req, res) => {
  return res.status(410).json({ error: 'Direct procurement creation is disabled. Complete the assigned officer workflow stages instead.' });
});

// Farmer sees only their own completed and in-progress procurement records.
router.get('/mine', requireAuth, requireRole('farmer'), async (req, res, next) => {
  try {
    const procurements = await Procurement.find({ farmer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('centre booking');
    res.json({ procurements });
  } catch (error) { next(error); }
});

module.exports = router;
