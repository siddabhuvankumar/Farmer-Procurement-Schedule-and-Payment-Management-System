const router = require('express').Router();
const Procurement = require('../models/Procurement');
const Booking = require('../models/Booking');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');

// officer records actual procurement for a processing booking
router.post('/', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const { bookingId, actualQtyKg, qualityGrade, pricePerKg, paymentStatus } = req.body;
    if (!bookingId || !actualQtyKg || !pricePerKg) {
      return res.status(400).json({ error: 'bookingId, actualQtyKg, pricePerKg required' });
    }
    const b = await Booking.findById(bookingId);
    if (!b) return res.status(404).json({ error: 'Booking not found' });
    if (!['processing', 'waiting'].includes(b.status)) {
      return res.status(400).json({ error: `Booking status is ${b.status}` });
    }

    const total = actualQtyKg * pricePerKg;
    const proc = await Procurement.create({
      booking: b._id,
      centre: b.centre,
      farmer: b.farmer,
      crop: b.crop,
      actualQtyKg,
      qualityGrade: qualityGrade || 'A',
      pricePerKg,
      totalAmount: total,
      paymentStatus: paymentStatus || 'paid',
      paymentRef: 'TXN' + Date.now(),
      recordedBy: req.user._id,
    });

    b.status = 'completed';
    b.completedAt = new Date();
    await b.save();

    emitQueue(b.centre);
    emitBooking(b._id);
    res.json({ procurement: proc, booking: b });
  } catch (e) { next(e); }
});

// farmer sees own procurement history
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const procs = await Procurement.find({ farmer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('centre booking');
    res.json({ procurements: procs });
  } catch (e) { next(e); }
});

module.exports = router;
