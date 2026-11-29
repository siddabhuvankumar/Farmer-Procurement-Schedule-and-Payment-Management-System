const router = require('express').Router();
const mongoose = require('mongoose');
const Procurement = require('../models/Procurement');
const Booking = require('../models/Booking');
const BookingEvent = require('../models/BookingEvent');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const { notifyUsers, notifyRoleAtCentre, notifyAdminsAtCentre } = require('../services/notifications');

function dateRange(date) {
  const start = new Date(`${date}T00:00:00.000+05:30`);
  return { $gte: start, $lt: new Date(start.getTime() + 86400000) };
}
function todayIST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}
function validDate(value) { return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value); }

// Worklist: only queue tokens reported at this officer's assigned centre.
router.get('/pending', requireAuth, requireRole('weighing_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const date = req.query.date || todayIST();
    if (!validDate(date)) return res.status(400).json({ error: 'date must use YYYY-MM-DD format.' });
    const tokens = await QueueToken.find({ centreId: req.user.centre, status: 'WAITING', reportedAt: dateRange(date) })
      .populate('farmerId', 'name phone village')
      .populate({ path: 'bookingId', select: 'crop expectedQtyKg status slot bookedAt', populate: { path: 'slot', select: 'date startTime endTime' } })
      .sort({ queuePosition: 1 });
    res.json({ tokens, date, count: tokens.length });
  } catch (error) { next(error); }
});

router.get('/history', requireAuth, requireRole('weighing_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const procurements = await Procurement.find({ centre: req.user.centre, status: { $in: ['WEIGHING_COMPLETED', 'GRADE_COMPLETED', 'REJECTED', 'PAID'] } })
      .populate('farmer', 'name phone')
      .populate({ path: 'booking', select: 'crop expectedQtyKg slot', populate: { path: 'slot', select: 'date startTime endTime' } })
      .sort({ weightRecordedAt: -1 }).limit(100);
    res.json({ procurements });
  } catch (error) { next(error); }
});

router.post('/weigh', requireAuth, requireRole('weighing_officer'), async (req, res, next) => {
  try {
    const { tokenId, actualWeight } = req.body;
    const weight = Number(actualWeight);
    if (!mongoose.isValidObjectId(tokenId)) return res.status(400).json({ error: 'A valid queue token ID is required.' });
    if (!Number.isFinite(weight) || weight <= 0) return res.status(400).json({ error: 'Actual weight must be greater than zero kilograms.' });
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });

    const token = await QueueToken.findOne({ _id: tokenId, centreId: req.user.centre, status: 'WAITING' });
    if (!token) return res.status(404).json({ error: 'Waiting queue token not found at your assigned centre.' });
    const booking = await Booking.findOne({ _id: token.bookingId, centre: req.user.centre, status: 'waiting' });
    if (!booking) return res.status(409).json({ error: 'The booking is not in the waiting stage. Refresh the worklist.' });

    // Claim the booking once so two weighing officers cannot process it simultaneously.
    const claimedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, centre: req.user.centre, status: 'waiting' },
      { $set: { status: 'processing' } },
      { new: true }
    );
    if (!claimedBooking) return res.status(409).json({ error: 'This booking is already being processed.' });

    let procurement;
    try {
      procurement = await Procurement.findOneAndUpdate(
        { booking: booking._id },
        { $set: {
          centre: booking.centre,
          farmer: booking.farmer,
          crop: booking.crop,
          organizationId: req.user.organizationId || undefined,
          actualWeight: weight,
          weightRecordedBy: req.user._id,
          weightRecordedAt: new Date(),
          status: 'WEIGHING_COMPLETED'
        }, $setOnInsert: { booking: booking._id } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      token.status = 'PROCESSING';
      token.processingStartedAt = new Date();
      await token.save();
    } catch (error) {
      await Booking.updateOne({ _id: booking._id, status: 'processing' }, { $set: { status: 'waiting' } }).catch(() => {});
      throw error;
    }

    await BookingEvent.create({ bookingId: booking._id, procurementId: procurement._id, eventType: 'WEIGHING_COMPLETED', description: `Weighing completed: ${weight} kg`, performedBy: req.user._id, performedByRole: req.user.role, previousStatus: 'waiting', newStatus: 'processing', metadata: { actualWeightKg: weight } });
    emitQueue(booking.centre);
    emitBooking(booking._id);
    await notifyRoleAtCentre(booking.centre, 'grade_officer', { type: 'PROCUREMENT_UPDATE', title: 'Weighing completed', message: `Weighing is complete for ${booking.crop}; quality inspection is pending.`, relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    await notifyUsers([booking.farmer], { type: 'PROCUREMENT_UPDATE', title: 'Crop weighing completed', message: `Your recorded crop weight is ${weight} kg. Quality inspection is next.`, relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    await notifyAdminsAtCentre(booking.centre, { type: 'ADMIN_ANNOUNCEMENT', title: 'Weighing completed', message: `Weighing was completed for ${booking.crop} (${weight} kg).`, relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    res.json({ procurement, booking: claimedBooking, message: 'Weight recorded. Sent to quality grading.' });
  } catch (error) { next(error); }
});

module.exports = router;
