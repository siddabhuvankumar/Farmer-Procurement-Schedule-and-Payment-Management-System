const router = require('express').Router();
const Procurement = require('../models/Procurement');
const QueueToken = require('../models/QueueToken');
const { requireAuth, requireRole } = require('../middleware/auth');
const { emitQueue } = require('../realtime/bus');

// Weighing Officer: Record actual weight
router.post('/weigh', requireAuth, requireRole('weighing_officer'), async (req, res, next) => {
  try {
    const { tokenId, actualWeight } = req.body;
    if (!tokenId || actualWeight === undefined) {
      return res.status(400).json({ error: 'tokenId and actualWeight are required' });
    }

    const token = await QueueToken.findById(tokenId);
    if (!token) return res.status(404).json({ error: 'Token not found' });

    // Find or create procurement record
    let procurement = await Procurement.findOne({ bookingId: token.bookingId });
    if (!procurement) {
      const booking = await mongoose.model('Booking').findById(token.bookingId);
      procurement = await Procurement.create({
        booking: token.bookingId,
        farmer: token.farmerId,
        centre: token.centreId,
        crop: booking.crop,
        status: 'WEIGHING'
      });
    }

    procurement.actualWeight = actualWeight;
    procurement.weightRecordedBy = req.user._id;
    procurement.weightRecordedAt = new Date();
    procurement.status = 'WEIGHING_COMPLETED';

    await procurement.save();

    // Update token status to show processing is moving
    token.status = 'PROCESSING';
    await token.save();

    emitQueue(token.centreId);
    res.json({ procurement });
  } catch (e) { next(e); }
});

module.exports = router;
