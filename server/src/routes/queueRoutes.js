const router = require('express').Router();
const Booking = require('../models/Booking');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');

// live queue for a centre on a date
router.get('/centre/:centreId', async (req, res, next) => {
  try {
    const { date } = req.query;
    const filter = { centre: req.params.centreId, status: { $in: ['waiting', 'processing'] } };
    if (date) {
      // join with slots to filter by date
      const Slot = require('../models/Slot');
      const slots = await Slot.find({ centre: req.params.centreId, date });
      const slotIds = slots.map(s => s._id);
      filter.slot = { $in: slotIds };
    }
    const queue = await Booking.find(filter).sort({ position: 1 }).populate('farmer slot');
    res.json({ queue });
  } catch (e) { next(e); }
});

// Legacy queue mutation endpoints are disabled. Stage transitions are now
// performed only by the assigned weighing, quality and payment officer APIs.
router.post('/advance/:centreId', requireAuth, (req, res) => {
  return res.status(410).json({ error: 'Manual queue advancement is disabled. Use the assigned officer workflow.' });
});

router.post('/start/:bookingId', requireAuth, (req, res) => {
  return res.status(410).json({ error: 'Manual queue start is disabled. Use the assigned officer workflow.' });
});

module.exports = router;
