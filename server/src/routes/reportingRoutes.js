const router = require('express').Router();
const Booking = require('../models/Booking');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue } = require('../realtime/bus');

// Farmer reports physically at the centre
router.post('/report', requireAuth, requireRole('reporting_officer'), async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ error: 'bookingId required' });

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'cancelled' || booking.status === 'completed') {
      return res.status(400).json({ error: 'Booking cannot be reported' });
    }

    // Core Principle: Token is generated ONLY after reporting
    const count = await QueueToken.countDocuments({
      centreId: booking.centre,
      createdAt: { $gte: new Date().setHours(0,0,0,0) }
    });

    const tokenNumber = `TKN-${String(count + 1).padStart(4, '0')}-${Date.now().toString().slice(-4)}`;

    const token = await QueueToken.create({
      tokenNumber,
      bookingId: booking._id,
      farmerId: booking.farmer,
      centreId: booking.centre,
      reportingOfficerId: req.user._id,
      queuePosition: count + 1,
      status: 'WAITING'
    });

    // Update booking status
    booking.status = 'waiting'; // or 'reported' if you add that status
    await booking.save();

    emitQueue(booking.centre);
    res.json({ token });
  } catch (e) { next(e); }
});

module.exports = router;
