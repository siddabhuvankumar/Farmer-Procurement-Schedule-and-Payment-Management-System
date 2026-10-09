const router = require('express').Router();
const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');
const { requireAuth, requireRole } = require('../middleware/auth');

// Payment Officer: Process final payment
router.post('/process', requireAuth, requireRole('payment_officer'), async (req, res, next) => {
  try {
    const { procurementId, amount, paymentMethod, transactionReference } = req.body;
    if (!procurementId || !amount || !paymentMethod) {
      return res.status(400).json({ error: 'procurementId, amount, and paymentMethod are required' });
    }

    const procurement = await Procurement.findById(procurementId);
    if (!procurement) return res.status(404).json({ error: 'Procurement record not found' });
    if (procurement.status !== 'GRADE_COMPLETED') {
      return res.status(400).json({ error: 'Procurement must be graded before payment' });
    }

    // Create Payment record
    const payment = await Payment.create({
      procurementId: procurement._id,
      farmerId: procurement.farmer,
      organizationId: procurement.organizationId, // assuming this is added to procurement
      centreId: procurement.centre,
      amount,
      paymentMethod,
      transactionReference,
      status: 'PAID',
      processedBy: req.user._id,
      processedAt: new Date()
    });

    // Update Procurement status
    procurement.procurementAmount = amount;
    procurement.status = 'PAID';
    await procurement.save();

    res.json({ payment, procurement });
  } catch (e) { next(e); }
});

module.exports = router;
