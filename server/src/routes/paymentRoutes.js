const router = require('express').Router();
const mongoose = require('mongoose');
const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const BookingEvent = require('../models/BookingEvent');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const { notifyUsers, notifyAdminsAtCentre } = require('../services/notifications');
const Slot = require('../models/Slot');
const { refreshDailyHistory } = require('../services/dailyHistory');
router.get('/pending', requireAuth, requireRole('payment_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const procurements = await Procurement.find({ centre: req.user.centre, status: 'GRADE_COMPLETED', qualityResult: 'ACCEPTED' })
      .populate('farmer', 'name phone village')
      .populate('booking', 'crop expectedQtyKg')
      .sort({ qualityCheckedAt: 1 });
    res.json({ procurements, count: procurements.length });
  } catch (error) { next(error); }
});

router.get('/history', requireAuth, requireRole('payment_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const payments = await Payment.find({ centreId: req.user.centre })
      .populate('farmerId', 'name phone')
      .populate('procurementId', 'crop actualWeight qualityGrade procurementAmount status')
      .sort({ createdAt: -1 }).limit(100);
    res.json({ payments });
  } catch (error) { next(error); }
});

router.post('/process', requireAuth, requireRole('payment_officer'), async (req, res, next) => {
  try {
    const { procurementId, ratePerKg, paymentMethod, transactionReference, paymentConfirmed } = req.body;
    const rate = Number(ratePerKg);
    if (!mongoose.isValidObjectId(procurementId)) return res.status(400).json({ error: 'A valid procurement ID is required.' });
    if (!Number.isFinite(rate) || rate <= 0) return res.status(400).json({ error: 'Rate per kilogram must be greater than zero.' });
    if (!['BANK_TRANSFER', 'UPI', 'DBT', 'OTHER'].includes(paymentMethod)) return res.status(400).json({ error: 'Select a valid payment method.' });
    if (typeof transactionReference !== 'string' || !transactionReference.trim()) return res.status(400).json({ error: 'Transaction reference is required for payment audit.' });
    if (paymentConfirmed !== true) return res.status(400).json({ error: 'Confirm that the payment has actually been transferred before marking it paid.' });
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });

    const procurement = await Procurement.findOne({ _id: procurementId, centre: req.user.centre, status: 'GRADE_COMPLETED', qualityResult: 'ACCEPTED' });
    if (!procurement) return res.status(409).json({ error: 'Only quality-approved procurements can be paid. Refresh the worklist.' });
    const amount = Math.round(Number(procurement.actualWeight) * rate * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Unable to calculate a valid payment amount from the recorded weight.' });
    const organizationId = procurement.organizationId || req.user.organizationId;
    if (!organizationId) return res.status(409).json({ error: 'Your account is not linked to an organization. Ask your Admin to correct the officer assignment before processing payments.' });

    // Claim the procurement first to prevent duplicate payment records.
    const claimed = await Procurement.findOneAndUpdate(
      { _id: procurement._id, centre: req.user.centre, status: 'GRADE_COMPLETED', qualityResult: 'ACCEPTED' },
      { $set: { status: 'PAYMENT_PROCESSING' } },
      { new: true }
    );
    if (!claimed) return res.status(409).json({ error: 'This procurement is already being processed for payment.' });

    let payment = null;
    try {
      payment = await Payment.create({
        procurementId: claimed._id,
        farmerId: claimed.farmer,
        organizationId,
        centreId: claimed.centre,
        amount,
        paymentMethod,
        transactionReference: transactionReference.trim(),
        status: 'PAID',
        processedBy: req.user._id,
        processedAt: new Date()
      });
      claimed.ratePerUnit = rate;
      claimed.procurementAmount = amount;
      claimed.status = 'PAID';
      claimed.completedAt = new Date();
      await claimed.save();
    } catch (error) {
      if (payment) await Payment.deleteOne({ _id: payment._id }).catch(() => {});
      await Procurement.updateOne({ _id: claimed._id, status: 'PAYMENT_PROCESSING' }, { $set: { status: 'GRADE_COMPLETED' } }).catch(() => {});
      throw error;
    }

    await Booking.updateOne({ _id: claimed.booking, centre: req.user.centre }, { $set: { status: 'completed', completedAt: new Date() }, $unset: { activeSlotKey: 1, activeCropDayKey: 1 } });
    await QueueToken.updateOne({ bookingId: claimed.booking, centreId: req.user.centre }, { $set: { status: 'COMPLETED', completedAt: new Date() } });
    await BookingEvent.create({ bookingId: claimed.booking, procurementId: claimed._id, eventType: 'PAYMENT_COMPLETED', description: `Payment recorded: INR ${amount.toFixed(2)}`, performedBy: req.user._id, performedByRole: req.user.role, metadata: { amount, paymentMethod, transactionReference: transactionReference.trim() } });
    const completedBooking = await Booking.findById(claimed.booking).select('slot');
    const completedSlot = completedBooking?.slot ? await Slot.findById(completedBooking.slot).select('date') : null;
    if (completedSlot?.date) await refreshDailyHistory(claimed.centre, completedSlot.date);
    emitQueue(claimed.centre);
    emitBooking(claimed.booking);
    await notifyUsers([claimed.farmer], { type: 'PAYMENT_UPDATE', title: 'Payment recorded', message: `Payment of ₹${amount.toFixed(2)} has been recorded. Reference: ${transactionReference.trim()}.`, relatedEntityType: 'Payment', relatedEntityId: payment._id });
    await notifyAdminsAtCentre(claimed.centreId, { type: 'ADMIN_ANNOUNCEMENT', title: 'Farmer payment recorded', message: `A payment of ₹${amount.toFixed(2)} was recorded.`, relatedEntityType: 'Payment', relatedEntityId: payment._id });
    res.status(201).json({ payment, procurement: claimed, message: 'Payment recorded and procurement completed.' });
  } catch (error) {
    if (error && error.code === 11000) return res.status(409).json({ error: 'A payment record already exists for this procurement.' });
    next(error);
  }
});

module.exports = router;
