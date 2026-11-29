const router = require('express').Router();
const mongoose = require('mongoose');
const Procurement = require('../models/Procurement');
const Booking = require('../models/Booking');
const BookingEvent = require('../models/BookingEvent');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue, emitBooking } = require('../realtime/bus');
const { notifyUsers, notifyRoleAtCentre, notifyAdminsAtCentre } = require('../services/notifications');

router.get('/pending', requireAuth, requireRole('grade_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const procurements = await Procurement.find({ centre: req.user.centre, status: 'WEIGHING_COMPLETED' })
      .populate('farmer', 'name phone village')
      .populate({ path: 'booking', select: 'crop expectedQtyKg status slot', populate: { path: 'slot', select: 'date startTime endTime' } })
      .sort({ weightRecordedAt: 1 });
    res.json({ procurements, count: procurements.length });
  } catch (error) { next(error); }
});

router.get('/history', requireAuth, requireRole('grade_officer'), async (req, res, next) => {
  try {
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });
    const procurements = await Procurement.find({ centre: req.user.centre, status: { $in: ['GRADE_COMPLETED', 'REJECTED', 'PAID'] } })
      .populate('farmer', 'name phone')
      .populate('booking', 'crop expectedQtyKg')
      .sort({ qualityCheckedAt: -1 }).limit(100);
    res.json({ procurements });
  } catch (error) { next(error); }
});

router.post('/grade', requireAuth, requireRole('grade_officer'), async (req, res, next) => {
  try {
    const { procurementId, qualityGrade, moisture, qualityResult, qualityRemarks } = req.body;
    const moistureValue = Number(moisture);
    if (!mongoose.isValidObjectId(procurementId)) return res.status(400).json({ error: 'A valid procurement ID is required.' });
    if (!qualityGrade || !['ACCEPTED', 'REJECTED'].includes(qualityResult)) return res.status(400).json({ error: 'Select a grade and a valid quality result.' });
    if (!Number.isFinite(moistureValue) || moistureValue < 0 || moistureValue > 100) return res.status(400).json({ error: 'Moisture must be between 0 and 100 percent.' });
    if (!req.user.centre) return res.status(403).json({ error: 'No procurement centre is assigned to your account.' });

    const procurement = await Procurement.findOneAndUpdate(
      { _id: procurementId, centre: req.user.centre, status: 'WEIGHING_COMPLETED' },
      { $set: {
        qualityGrade: String(qualityGrade).trim(),
        moisture: moistureValue,
        qualityResult,
        qualityRemarks: String(qualityRemarks || '').trim(),
        qualityCheckedBy: req.user._id,
        qualityCheckedAt: new Date(),
        status: qualityResult === 'ACCEPTED' ? 'GRADE_COMPLETED' : 'REJECTED'
      } },
      { new: true, runValidators: true }
    );
    if (!procurement) return res.status(409).json({ error: 'This procurement is no longer awaiting grading. Refresh the worklist.' });

    if (qualityResult === 'REJECTED') {
      await Booking.updateOne({ _id: procurement.booking, centre: req.user.centre }, { $set: { status: 'completed', completedAt: new Date() } });
      await QueueToken.updateOne({ bookingId: procurement.booking, centreId: req.user.centre }, { $set: { status: 'COMPLETED', completedAt: new Date() } });
    }
    await BookingEvent.create({ bookingId: procurement.booking, procurementId: procurement._id, eventType: 'GRADE_COMPLETED', description: `Quality result: ${qualityResult}`, performedBy: req.user._id, performedByRole: req.user.role, metadata: { qualityGrade, moisture: moistureValue, qualityResult, qualityRemarks } });
    emitQueue(procurement.centre);
    emitBooking(procurement.booking);
    await notifyUsers([procurement.farmer], { type: 'PROCUREMENT_UPDATE', title: qualityResult === 'ACCEPTED' ? 'Quality approved' : 'Crop rejected', message: qualityResult === 'ACCEPTED' ? `Your crop passed quality inspection with grade ${qualityGrade}.` : 'Your crop did not pass quality inspection. Contact the procurement centre for details.', relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    await notifyAdminsAtCentre(procurement.centre, { type: 'ADMIN_ANNOUNCEMENT', title: 'Quality inspection completed', message: `${procurement.crop} quality result: ${qualityResult} (grade ${qualityGrade}).`, relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    if (qualityResult === 'ACCEPTED') await notifyRoleAtCentre(procurement.centre, 'payment_officer', { type: 'PROCUREMENT_UPDATE', title: 'Payment pending', message: `Quality-approved ${procurement.crop} procurement is ready for payment.`, relatedEntityType: 'Procurement', relatedEntityId: procurement._id });
    res.json({ procurement, message: qualityResult === 'ACCEPTED' ? 'Quality approved. Sent to payment.' : 'Quality rejected. Procurement closed without payment.' });
  } catch (error) { next(error); }
});

module.exports = router;
