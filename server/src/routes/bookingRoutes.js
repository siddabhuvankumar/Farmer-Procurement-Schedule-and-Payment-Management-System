const router = require('express').Router();
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const axios = require('axios');
const { notifyUsers, notifyAdminsAtCentre } = require('../services/notifications');
const BookingEvent = require('../models/BookingEvent');

const AI_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const ACTIVE_STATUSES = ['booked', 'waiting', 'processing'];

// Only farmers can reserve a slot. Capacity is reserved atomically to prevent overbooking.
router.post('/', requireAuth, requireRole('farmer'), async (req, res, next) => {
  let reservedSlot = null;
  try {
    const { slotId, crop, expectedQtyKg } = req.body;
    const quantity = Number(expectedQtyKg);
    const cleanCrop = typeof crop === 'string' ? crop.trim() : '';

    if (!mongoose.isValidObjectId(slotId)) return res.status(400).json({ error: 'A valid slotId is required.' });
    if (!cleanCrop) return res.status(400).json({ error: 'Crop is required.' });
    if (!Number.isFinite(quantity) || quantity <= 0) return res.status(400).json({ error: 'Expected quantity must be greater than zero kilograms.' });

    const slotInfo = await Slot.findById(slotId).populate('centre');
    if (!slotInfo) return res.status(404).json({ error: 'Slot not found.' });
    if (!slotInfo.centre || !slotInfo.centre.active) return res.status(400).json({ error: 'This procurement centre is not active.' });
    const acceptedCrops = (slotInfo.centre.cropsAccepted || []).flatMap(value => String(value).split(',')).map(value => value.trim().toLowerCase()).filter(Boolean);
    if (acceptedCrops.length && !acceptedCrops.includes(cleanCrop.toLowerCase())) {
      return res.status(400).json({ error: 'This crop is not accepted at the selected procurement centre.' });
    }

    // Prevent the same farmer from booking one slot more than once, even for another crop.
    const existingSlotBooking = await Booking.findOne({ farmer: req.user._id, slot: slotInfo._id, status: { $in: ACTIVE_STATUSES } }).select('_id');
    if (existingSlotBooking) return res.status(409).json({ error: 'You have already booked this procurement slot. Please select another slot.' });

    // A farmer may sell each crop only once per centre per local procurement date, regardless of slot.
    const sameDayDuplicate = await Booking.findOne({ farmer: req.user._id, centre: slotInfo.centre._id, crop: { $regex: `^${cleanCrop}$`, $options: 'i' }, status: { $in: ACTIVE_STATUSES }, slot: { $in: await Slot.find({ centre: slotInfo.centre._id, date: slotInfo.date }).distinct('_id') } }).select('_id');
    if (sameDayDuplicate) return res.status(409).json({ error: `You have already booked ${cleanCrop} at this procurement centre for this date. A crop can be booked only once per day. Choose another crop or date.` });

    // Single atomic update: two farmers cannot reserve the final space simultaneously.
    const currentBooked = Number(slotInfo.booked || 0);
    reservedSlot = await Slot.findOneAndUpdate(
      { _id: slotInfo._id, status: 'open', $expr: { $lt: ['$booked', '$capacity'] } },
      [{ $set: {
        booked: { $add: [{ $ifNull: ['$booked', 0] }, 1] },
        status: { $cond: [
          { $gte: [{ $add: [{ $ifNull: ['$booked', 0] }, 1] }, '$capacity'] },
          'full',
          '$status'
        ] }
      } }],
      { new: true }
    );
    if (!reservedSlot) return res.status(409).json({ error: 'This slot is closed or has just become full. Please select another slot.' });

    let predictedWait = 0;
    try {
      const prediction = await axios.post(`${AI_URL}/predict-wait`, {
        centreId: reservedSlot.centre,
        slotId: reservedSlot._id,
        position: Number(reservedSlot.booked),
        slotCapacity: reservedSlot.capacity,
        slotDate: reservedSlot.date,
      }, { timeout: 1500 });
      predictedWait = Number(prediction.data?.waitMin) || 0;
    } catch (_) { /* AI prediction is optional; booking must still work. */ }

    const booking = await Booking.create({
      farmer: req.user._id,
      centre: reservedSlot.centre,
      slot: reservedSlot._id,
      activeSlotKey: `${req.user._id}:${reservedSlot._id}`,
      activeCropDayKey: `${req.user._id}:${reservedSlot.centre}:${reservedSlot.date}:${cleanCrop.toLowerCase()}`,
      crop: cleanCrop,
      expectedQtyKg: quantity,
      position: Number(reservedSlot.booked),
      predictedWaitMin: predictedWait,
      status: 'booked',
    });

    await BookingEvent.create({ bookingId: booking._id, eventType: 'BOOKING_CREATED', description: `Farmer booked ${cleanCrop}`, performedBy: req.user._id, performedByRole: req.user.role, newStatus: 'booked', metadata: { centreId: booking.centre, slotId: booking.slot, crop: cleanCrop, expectedQtyKg: quantity } });
    emitQueue(reservedSlot.centre);
    emitBooking(booking._id);
    const populated = await Booking.findById(booking._id).populate('centre slot');
    await notifyUsers([req.user._id], { type: 'BOOKING_CONFIRMED', title: 'Booking confirmed', message: `Your ${cleanCrop} booking has been confirmed.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    await notifyAdminsAtCentre(booking.centre, { type: 'ADMIN_ANNOUNCEMENT', title: 'New farmer booking', message: `A farmer booked ${cleanCrop} at your procurement centre.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    return res.status(201).json({ booking: populated });
  } catch (error) {
    // If booking creation failed after capacity reservation, release that reservation.
    if (reservedSlot) {
      await Slot.findOneAndUpdate(
        { _id: reservedSlot._id, booked: { $gt: 0 } },
        [{ $set: {
          booked: { $max: [0, { $subtract: ['$booked', 1] }] },
          status: { $cond: [{ $eq: ['$status', 'full'] }, 'open', '$status'] }
        } }]
      ).catch(() => {});
    }
    if (error && error.code === 11000) {
      if (error.keyPattern?.activeCropDayKey) return res.status(409).json({ error: 'You already have an active booking for this crop at this centre on this date.' });
      return res.status(409).json({ error: 'You have already booked this procurement slot. Please select another slot.' });
    }
    next(error);
  }
});

// Farmer's complete booking history.
router.get('/mine', requireAuth, requireRole('farmer'), async (req, res, next) => {
  try {
    const bookings = await Booking.find({ farmer: req.user._id })
      .sort({ createdAt: -1 })
      .populate('centre', 'name district state')
      .populate('slot', 'date startTime endTime');
    const ids = bookings.map(booking => booking._id);
    const tokens = ids.length ? await QueueToken.find({ bookingId: { $in: ids } }).select('bookingId tokenNumber queuePosition status reportedAt') : [];
    const tokenByBooking = new Map(tokens.map(token => [String(token.bookingId), token]));
    res.json({ bookings: bookings.map(booking => ({ ...booking.toObject(), queueToken: tokenByBooking.get(String(booking._id)) || null })) });
  } catch (e) { next(e); }
});

// Most recent booking that is still in progress.
router.get('/my-current', requireAuth, requireRole('farmer'), async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ farmer: req.user._id, status: { $in: ACTIVE_STATUSES } })
      .sort({ createdAt: -1 })
      .populate('centre', 'name district state')
      .populate('slot', 'date startTime endTime');
    if (!booking) return res.json({ booking: null });
    const queueToken = await QueueToken.findOne({ bookingId: booking._id })
      .select('tokenNumber queuePosition status reportedAt');
    res.json({ booking: { ...booking.toObject(), queueToken } });
  } catch (e) { next(e); }
});

// Officer-side lookup retained for existing officer workflows.
router.get('/slot/:slotId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const bookings = await Booking.find({ slot: req.params.slotId })
      .sort({ position: 1 })
      .populate('farmer', 'name phone village')
      .populate('slot centre');
    res.json({ bookings });
  } catch (e) { next(e); }
});

// Farmers may cancel only their own booking before physical reporting.
router.post('/:id/cancel', requireAuth, requireRole('farmer'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid booking id.' });
    const previousBooking = await Booking.findOne({ _id: req.params.id, farmer: req.user._id }).select('status');
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, farmer: req.user._id, status: { $in: ['booked', 'no_show'] } },
      { $set: { status: 'cancelled' }, $unset: { activeSlotKey: 1, activeCropDayKey: 1 } },
      { new: true }
    );
    if (!booking) {
      const exists = await Booking.findOne({ _id: req.params.id, farmer: req.user._id });
      if (!exists) return res.status(404).json({ error: 'Booking not found.' });
      return res.status(409).json({ error: 'Only a booking that has not yet been reported can be cancelled.' });
    }

    await Slot.findOneAndUpdate(
      { _id: booking.slot, booked: { $gt: 0 } },
      [{ $set: {
        booked: { $max: [0, { $subtract: ['$booked', 1] }] },
        status: { $cond: [{ $eq: ['$status', 'full'] }, 'open', '$status'] }
      } }]
    );
    await BookingEvent.create({ bookingId: booking._id, eventType: 'BOOKING_CANCELLED', description: 'Farmer cancelled booking', performedBy: req.user._id, performedByRole: req.user.role, previousStatus: previousBooking?.status || 'booked', newStatus: 'cancelled' });
    await notifyAdminsAtCentre(booking.centre, { type: 'BOOKING_CANCELLED', title: 'Farmer cancelled booking', message: `A farmer cancelled their ${booking.crop} booking.`, relatedEntityType: 'Booking', relatedEntityId: booking._id });
    emitQueue(booking.centre);
    emitBooking(booking._id);
    res.json({ booking });
  } catch (e) { next(e); }
});

// Farmers can reschedule a no-show booking into another available slot at the same centre.
router.post('/:id/reschedule', requireAuth, requireRole('farmer'), async (req, res, next) => {
  let reserved = null;
  let bookingUpdated = false;
  try {
    const { slotId } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(slotId)) return res.status(400).json({ error: 'Valid booking and slot IDs are required.' });
    const oldBooking = await Booking.findOne({ _id: req.params.id, farmer: req.user._id, status: 'no_show' });
    if (!oldBooking) return res.status(404).json({ error: 'No reschedulable booking was found.' });
    const newSlot = await Slot.findById(slotId).populate('centre');
    if (!newSlot || String(newSlot.centre?._id) !== String(oldBooking.centre) || newSlot.status !== 'open' || newSlot.booked >= newSlot.capacity) return res.status(409).json({ error: 'Select an available slot at the same procurement centre.' });
    const sameSlotBooking = await Booking.findOne({ _id: { $ne: oldBooking._id }, farmer: req.user._id, slot: newSlot._id, status: { $in: ACTIVE_STATUSES } }).select('_id');
    if (sameSlotBooking) return res.status(409).json({ error: 'You already have a booking in this procurement slot. Choose another slot.' });

    const duplicate = await Booking.findOne({ _id: { $ne: oldBooking._id }, farmer: req.user._id, centre: oldBooking.centre, crop: { $regex: `^${oldBooking.crop}$`, $options: 'i' }, status: { $in: ACTIVE_STATUSES }, slot: { $in: await Slot.find({ centre: oldBooking.centre, date: newSlot.date }).distinct('_id') } });
    if (duplicate) return res.status(409).json({ error: 'You already have an active booking for this crop on the selected date.' });
    reserved = await Slot.findOneAndUpdate(
      { _id: newSlot._id, status: 'open', $expr: { $lt: ['$booked', '$capacity'] } },
      [{ $set: {
        booked: { $add: [{ $ifNull: ['$booked', 0] }, 1] },
        status: { $cond: [{ $gte: [{ $add: [{ $ifNull: ['$booked', 0] }, 1] }, '$capacity'] }, 'full', '$status'] }
      } }],
      { new: true }
    );
    if (!reserved) return res.status(409).json({ error: 'That slot is no longer available.' });
    const previousSlotId = oldBooking.slot;
    oldBooking.slot = reserved._id; oldBooking.activeSlotKey = `${req.user._id}:${reserved._id}`; oldBooking.activeCropDayKey = `${req.user._id}:${reserved.centre}:${reserved.date}:${oldBooking.crop.toLowerCase()}`; oldBooking.status = 'booked'; oldBooking.position = reserved.booked; oldBooking.bookedAt = new Date();
    await oldBooking.save();
    bookingUpdated = true;
    if (String(previousSlotId) !== String(reserved._id)) {
      await Slot.findOneAndUpdate(
        { _id: previousSlotId, booked: { $gt: 0 } },
        [{ $set: { booked: { $max: [0, { $subtract: ['$booked', 1] }] }, status: { $cond: [{ $eq: ['$status', 'full'] }, 'open', '$status'] } } }]
      );
    }
    await BookingEvent.create({ bookingId: oldBooking._id, eventType: 'BOOKING_CREATED', description: 'Farmer rescheduled after no-show', performedBy: req.user._id, performedByRole: 'farmer', previousStatus: 'no_show', newStatus: 'booked', metadata: { newSlotId: reserved._id, date: reserved.date } });
    emitQueue(oldBooking.centre); emitBooking(oldBooking._id);
    await notifyUsers([req.user._id], { type: 'BOOKING_CONFIRMED', title: 'Booking rescheduled', message: `Your ${oldBooking.crop} booking has been moved to ${reserved.date}, ${reserved.startTime}–${reserved.endTime}.`, relatedEntityType: 'Booking', relatedEntityId: oldBooking._id });
    res.json({ booking: await Booking.findById(oldBooking._id).populate('centre slot') });
  } catch (e) {
    if (reserved && !bookingUpdated) {
      await Slot.findOneAndUpdate({ _id: reserved._id, booked: { $gt: 0 } }, [{ $set: { booked: { $max: [0, { $subtract: ['$booked', 1] }] }, status: { $cond: [{ $eq: ['$status', 'full'] }, 'open', '$status'] } } }]).catch(() => {});
    }
    if (e && e.code === 11000) return res.status(409).json({ error: 'This reschedule conflicts with another active booking. Choose another date or slot.' });
    next(e);
  }
});

module.exports = router;
