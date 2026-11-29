const router = require('express').Router();
const crypto = require('crypto');
const Booking = require('../models/Booking');

const BookingEvent = require('../models/BookingEvent');
const Slot = require('../models/Slot');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const { notifyUsers, notifyRoleAtCentre, notifyAdminsAtCentre } = require('../services/notifications');

function dayRange(dateString) {
  const start = new Date(`${dateString}T00:00:00.000+05:30`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { $gte: start, $lt: end };
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

router.post('/:bookingId/no-show', requireAuth, requireRole('procurement_officer'), async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.bookingId, centre: req.user.centre, status: 'booked' }).populate('slot', 'date startTime endTime');
    if (!booking) return res.status(404).json({ error: 'Active unreported booking not found at your centre.' });
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    if (booking.slot?.date >= today) return res.status(409).json({ error: 'A booking can be marked no-show only after its scheduled date/slot has passed.' });
    booking.status = 'no_show'; await booking.save();
    await BookingEvent.create({ bookingId: booking._id, eventType: 'REPORTING_REMINDER_SENT', description: 'Procurement Officer marked the appointment as missed and requested farmer action', performedBy: req.user._id, performedByRole: req.user.role, previousStatus: 'booked', newStatus: 'no_show' });
    await notifyUsers([booking.farmer], { type: 'BOOKING_ACTION_REQUIRED', title: 'Your procurement slot was missed', message: 'Your scheduled slot has passed and arrival was not recorded. Please open your booking dashboard to reschedule this booking or cancel it if you no longer need the slot.', relatedEntityType: 'Booking', relatedEntityId: booking._id });
    emitBooking(booking._id); emitQueue(booking.centre);
    res.json({ booking, message: 'Farmer notified about the missed appointment.' });
  } catch (e) { next(e); }
});

// Bookings scheduled for the selected day at this reporting officer's assigned centre.
router.get('/pending', requireAuth, requireRole('reporting_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) {
      return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    }
    const date = req.query.date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    if (!validDate(date)) return res.status(400).json({ error: 'date must use YYYY-MM-DD format.' });

    const slots = await Slot.find({ centre: req.user.centre, date }).select('_id');
    const slotIds = slots.map(slot => slot._id);
    const bookings = slotIds.length
      ? await Booking.find({
          centre: req.user.centre,
          slot: { $in: slotIds },
          status: 'booked'
        })
          .populate('farmer', 'name phone village district')
          .populate('slot', 'date startTime endTime')
          .sort({ bookedAt: 1 })
      : [];

    res.json({ bookings, date, count: bookings.length });
  } catch (error) { next(error); }
});

// Recent reports made at this reporting officer's assigned centre.
router.get('/history', requireAuth, requireRole('reporting_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) {
      return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    }
    const date = req.query.date;
    if (date && !validDate(date)) return res.status(400).json({ error: 'date must use YYYY-MM-DD format.' });
    const filter = { centreId: req.user.centre };
    if (date) filter.reportedAt = dayRange(date);

    const tokens = await QueueToken.find(filter)
      .populate('farmerId', 'name phone')
      .populate({ path: 'bookingId', select: 'crop expectedQtyKg status slot', populate: { path: 'slot', select: 'date startTime endTime' } })
      .sort({ reportedAt: -1 })
      .limit(100);
    res.json({ tokens });
  } catch (error) { next(error); }
});

// Queue token is issued only after the officer explicitly confirms physical presence.
router.post('/report', requireAuth, requireRole('reporting_officer'), async (req, res, next) => {
  let changedBookingId = null;
  let createdTokenId = null;
  try {
    const { bookingId, physicallyVerified } = req.body;
    if (!bookingId) return res.status(400).json({ error: 'bookingId is required.' });
    if (physicallyVerified !== true) {
      return res.status(400).json({ error: 'Confirm that the farmer is physically present before issuing a queue token.' });
    }
    if (!req.user.centre) {
      return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    }

    const booking = await Booking.findOne({ _id: bookingId, centre: req.user.centre })
      .populate('farmer', 'name phone')
      .populate('slot', 'date startTime endTime');
    if (!booking) return res.status(404).json({ error: 'Booking not found at your assigned centre.' });

    const existingToken = await QueueToken.findOne({ bookingId: booking._id });
    if (existingToken) {
      return res.status(409).json({ error: 'A queue token has already been issued for this booking.', token: existingToken });
    }
    if (booking.status !== 'booked') {
      return res.status(409).json({ error: `This booking cannot be reported because its status is '${booking.status}'.` });
    }

    const reportedAt = new Date();
    const startOfDay = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(reportedAt) + 'T00:00:00.000+05:30');
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    const count = await QueueToken.countDocuments({
      centreId: booking.centre,
      reportedAt: { $gte: startOfDay, $lt: endOfDay }
    });
    const tokenNumber = `TKN-${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(reportedAt).replaceAll('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    // Unique bookingId on QueueToken prevents duplicate tokens; conditional status update
    // prevents two reporting officers from reporting the same booking concurrently.
    const token = await QueueToken.create({
      tokenNumber,
      bookingId: booking._id,
      farmerId: booking.farmer._id || booking.farmer,
      centreId: booking.centre,
      reportingOfficerId: req.user._id,
      queuePosition: count + 1,
      status: 'WAITING',
      reportedAt
    });
    createdTokenId = token._id;

    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, centre: req.user.centre, status: 'booked' },
      { $set: { status: 'waiting', position: count + 1 } },
      { new: true }
    );
    if (!updatedBooking) {
      await QueueToken.deleteOne({ _id: createdTokenId });
      createdTokenId = null;
      return res.status(409).json({ error: 'This booking has already been reported or changed. Refresh the worklist.' });
    }
    changedBookingId = updatedBooking._id;

    await BookingEvent.create({ bookingId: booking._id, eventType: 'TOKEN_GENERATED', description: `Physical arrival verified; token ${tokenNumber} generated`, performedBy: req.user._id, performedByRole: req.user.role, previousStatus: 'booked', newStatus: 'waiting', metadata: { tokenNumber } });
    emitQueue(booking.centre);
    emitBooking(booking._id);
    await notifyUsers([booking.farmer._id || booking.farmer], { type: 'TOKEN_GENERATED', title: 'Queue token generated', message: `Your queue token is ${tokenNumber}. Please wait for your turn.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    await notifyAdminsAtCentre(booking.centre, { type: 'ADMIN_ANNOUNCEMENT', title: 'Farmer arrival verified', message: `A farmer arrived and queue token ${tokenNumber} was issued.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    await notifyRoleAtCentre(booking.centre, 'weighing_officer', { type: 'QUEUE_UPDATE', title: 'Farmer ready for weighing', message: `A farmer with token ${tokenNumber} is ready for weighing.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    res.status(201).json({ token, booking: updatedBooking, message: 'Farmer verified and queue token generated.' });
  } catch (error) {
    // If token creation succeeded but a later operation failed, avoid leaving an orphan token.
    if (createdTokenId && !changedBookingId) {
      await QueueToken.deleteOne({ _id: createdTokenId }).catch(() => {});
    }
    if (error && error.code === 11000) {
      return res.status(409).json({ error: 'A queue token already exists for this booking.' });
    }
    next(error);
  }
});


module.exports = router;
