const router = require('express').Router();
const ProcurementCentre = require('../models/ProcurementCentre');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');
const { requireAuth, requireRole } = require('../middleware/auth');

// Public: list available slots for farmer booking.
router.get('/', async (req, res, next) => {
  try {
    const { centre, date } = req.query;
    if (!centre || !date) return res.status(400).json({ error: 'centre and date query required' });
    const slots = await Slot.find({ centre, date }).sort({ startTime: 1 });
    res.json({ slots });
  } catch (e) { next(e); }
});

// Procurement Officer: overview for the officer's assigned centre only.
router.get('/officer/overview', requireAuth, requireRole('procurement_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(400).json({ error: 'No procurement centre is assigned to your account.' });
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const centre = await ProcurementCentre.findById(req.user.centre);
    if (!centre || !centre.active) return res.status(404).json({ error: 'Assigned procurement centre is unavailable.' });

    const slots = await Slot.find({ centre: centre._id, date }).sort({ startTime: 1 });
    const bookings = await Booking.find({ centre: centre._id, slot: { $in: slots.map(s => s._id) } })
      .populate('farmer', 'name phone village')
      .populate('slot', 'date startTime endTime')
      .sort({ createdAt: -1 });

    const summary = {
      totalSlots: slots.length,
      openSlots: slots.filter(s => s.status === 'open').length,
      fullSlots: slots.filter(s => s.status === 'full').length,
      closedSlots: slots.filter(s => s.status === 'closed').length,
      totalCapacity: slots.reduce((sum, s) => sum + s.capacity, 0),
      bookedCapacity: slots.reduce((sum, s) => sum + s.booked, 0),
      totalBookings: bookings.length,
      waitingBookings: bookings.filter(b => b.status === 'waiting').length,
      completedBookings: bookings.filter(b => b.status === 'completed').length,
      cancelledBookings: bookings.filter(b => b.status === 'cancelled').length,
    };
    res.json({ centre, date, slots, bookings, summary });
  } catch (e) { next(e); }
});

// Procurement Officer: generate slots for their assigned centre only.
router.post('/officer/generate', requireAuth, requireRole('procurement_officer'), async (req, res, next) => {
  try {
    const { date, days = 1, capacityPerSlot } = req.body;
    if (!req.user.centre) return res.status(400).json({ error: 'No procurement centre is assigned to your account.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'date must use YYYY-MM-DD format.' });
    if (!Number.isInteger(days) || days < 1 || days > 14) return res.status(400).json({ error: 'days must be between 1 and 14.' });

    const centre = await ProcurementCentre.findById(req.user.centre);
    if (!centre || !centre.active) return res.status(404).json({ error: 'Assigned procurement centre is unavailable.' });

    const [openHour, openMinute] = centre.openTime.split(':').map(Number);
    const [closeHour, closeMinute] = centre.closeTime.split(':').map(Number);
    const opening = openHour * 60 + openMinute;
    const closing = closeHour * 60 + closeMinute;
    if (!Number.isFinite(opening) || !Number.isFinite(closing) || closing <= opening || centre.slotDurationMin <= 0) {
      return res.status(400).json({ error: 'Centre operating hours or slot duration are invalid. Ask your Admin to correct the centre settings.' });
    }

    const slotsPerDay = Math.floor((closing - opening) / centre.slotDurationMin);
    if (!slotsPerDay) return res.status(400).json({ error: 'No slots fit within the centre operating hours.' });
    const defaultCapacity = Math.max(1, Math.floor(centre.dailyCapacity / slotsPerDay));
    const capacity = capacityPerSlot === undefined ? defaultCapacity : Number(capacityPerSlot);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > centre.dailyCapacity) {
      return res.status(400).json({ error: `capacityPerSlot must be between 1 and ${centre.dailyCapacity}.` });
    }

    const startDate = new Date(`${date}T00:00:00`);
    if (Number.isNaN(startDate.getTime())) return res.status(400).json({ error: 'Invalid date.' });
    const operations = [];
    for (let dayIndex = 0; dayIndex < days; dayIndex++) {
      const day = new Date(startDate);
      day.setDate(day.getDate() + dayIndex);
      const ymd = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      for (let index = 0; index < slotsPerDay; index++) {
        const start = opening + index * centre.slotDurationMin;
        const end = start + centre.slotDurationMin;
        const time = value => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
        operations.push({
          updateOne: {
            filter: { centre: centre._id, date: ymd, startTime: time(start) },
            update: { $setOnInsert: { centre: centre._id, date: ymd, startTime: time(start), endTime: time(end), capacity, booked: 0, status: 'open' } },
            upsert: true,
          }
        });
      }
    }
    const result = await Slot.bulkWrite(operations, { ordered: false });
    res.status(201).json({ message: 'Slot schedule generated. Existing slots were preserved.', created: result.upsertedCount || 0, matched: result.matchedCount || 0 });
  } catch (e) { next(e); }
});

// Procurement Officer: open or close a slot at their assigned centre.
router.patch('/officer/:slotId/status', requireAuth, requireRole('procurement_officer'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['open', 'closed'].includes(status)) return res.status(400).json({ error: 'Status must be open or closed.' });
    if (!req.user.centre) return res.status(400).json({ error: 'No procurement centre is assigned to your account.' });
    const slot = await Slot.findOne({ _id: req.params.slotId, centre: req.user.centre });
    if (!slot) return res.status(404).json({ error: 'Slot not found for your assigned centre.' });
    if (status === 'open' && slot.booked >= slot.capacity) return res.status(409).json({ error: 'This slot is already at capacity and cannot be reopened.' });
    slot.status = status;
    await slot.save();
    res.json({ slot });
  } catch (e) { next(e); }
});

// Slot creation is intentionally restricted to the Procurement Officer routes above.

module.exports = router;
