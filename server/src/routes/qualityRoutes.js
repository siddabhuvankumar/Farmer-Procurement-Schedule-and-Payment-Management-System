const router = require('express').Router();
const Procurement = require('../models/Procurement');
const { requireAuth, requireRole } = require('../middleware/auth');

// Grade Officer: Record quality/grade
router.post('/grade', requireAuth, requireRole('grade_officer'), async (req, res, next) => {
  try {
    const { procurementId, qualityGrade, moisture, qualityResult, qualityRemarks } = req.body;
    if (!procurementId || !qualityGrade || !qualityResult) {
      return res.status(400).json({ error: 'procurementId, qualityGrade and qualityResult are required' });
    }

    const procurement = await Procurement.findById(procurementId);
    if (!procurement) return res.status(404).json({ error: 'Procurement record not found' });
    if (procurement.status !== 'WEIGHING_COMPLETED') {
      return res.status(400).json({ error: 'Procurement must be weighed before grading' });
    }

    procurement.qualityGrade = qualityGrade;
    procurement.moisture = moisture;
    procurement.qualityResult = qualityResult;
    procurement.qualityRemarks = qualityRemarks;
    procurement.qualityCheckedBy = req.user._id;
    procurement.qualityCheckedAt = new Date();
    procurement.status = 'GRADE_COMPLETED';

    await procurement.save();
    res.json({ procurement });
  } catch (e) { next(e); }
});

module.exports = router;
