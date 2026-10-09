const router = require('express').Router();
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const ProcurementCentre = require('../models/ProcurementCentre');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const axios = require('axios');

const AI_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// farmer books a slot
router.post('/', requireAuth, requireRole('farmer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const { slotId, crop, expectedQtyKg } = req.body;
    if (!slotId || !crop || !expectedQtyKg) {
      return res.status(400).json({ error: 'slotId, crop, expectedQtyKg required' });
    }
    const slot = await Slot.findById(slotId);
    if (!slot) return res.status(404).json({ error: 'Slot not found' });
    if (slot.status === 'closed') return res.status(400).json({ error: 'Slot closed' });
    if (slot.booked >= slot.capacity) return res.status(409).json({ error: 'Slot full' });

    // ask AI for predicted wait
    let predictedWait = 0;
    try {
      const r = await axios.post(`${AI_URL}/predict-wait`, {
        centreId: slot.centre,
        slotId: slot._id,
        position: slot.booked + 1,
        slotCapacity: slot.capacity,
        slotDate: slot.date,
      }, { timeout: 1500 });
      predictedWait = r.data?.waitMin ?? 0;
    } catch (_) { /* AI optional */ }

    const booking = await Booking.create({
      farmer: req.user._id,
      centre: slot.centre,
      slot: slot._id,
      crop,
      expectedQtyKg,
      position: slot.booked + 1,
      predictedWaitMin: predictedWait,
    });

    slot.booked += 1;
    if (slot.booked >= slot.capacity) slot.status = 'full';
    await slot.save();

    emitQueue(slot.centre);
    emitBooking(booking._id);
    res.json({ booking });
  } catch (e) { next(e); }
});

// farmer's own bookings
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ farmer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('centre slot');
    res.json({ bookings });
  } catch (e) { next(e); }
});

// officer/admin: list bookings for a slot
router.get('/slot/:slotId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const bookings = await Booking.find({ slot: req.params.slotId })
      .sort({ position: 1 })
      .populate('farmer slot centre');
    res.json({ bookings });
  } catch (e) { next(e); }
});

// cancel a booking (farmer or admin)
router.post('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const b = await Booking.findById(req.params.id);
    if (!b) return res.status(404).json({ error: 'Booking not found' });
    if (req.user.role === 'farmer' && String(b.farmer) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Not your booking' });
    }
    if (['completed', 'cancelled'].includes(b.status)) {
      return res.status(400).json({ error: 'Already closed' });
    }
    b.status = 'cancelled';
    await b.save();

    // free the slot
    const slot = await Slot.findById(b.slot);
    if (slot) {
      slot.booked = Math.max(0, slot.booked - 1);
      if (slot.status === 'full') slot.status = 'open';
      await slot.save();
    }
    emitQueue(b.centre);
    emitBooking(b._id);
    res.json({ booking: b });
  } catch (e) { next(e); }
});

module.exports = router;
