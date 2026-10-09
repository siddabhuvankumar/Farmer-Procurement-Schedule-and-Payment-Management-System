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

// officer advances queue: mark current processing → completed, next waiting → processing
router.post('/advance/:centreId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const centreId = req.params.centreId;
    const current = await Booking.findOne({ centre: centreId, status: 'processing' });
    if (current) {
      current.status = 'completed';
      current.completedAt = new Date();
      await current.save();
    }
    const next = await Booking.findOne({ centre: centreId, status: 'waiting' }).sort({ position: 1 });
    let nextToken = null;
    if (next) {
      next.status = 'processing';
      await next.save();
      nextToken = next.token;
    }
    emitQueue(centreId);
    res.json({ ok: true, nextToken });
  } catch (e) { next(e); }
});

// mark a specific booking as processing (officer override)
router.post('/start/:bookingId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const b = await Booking.findById(req.params.bookingId);
    if (!b) return res.status(404).json({ error: 'Not found' });
    b.status = 'processing';
    await b.save();
    emitQueue(b.centre);
    emitBooking(b._id);
    res.json({ booking: b });
  } catch (e) { next(e); }
});

module.exports = router;
