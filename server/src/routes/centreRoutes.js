const router = require('express').Router();
const ProcurementCentre = require('../models/ProcurementCentre');
const { requireAuth, requireRole } = require('../middleware/auth');

// list all centres (public)
router.get('/', async (req, res, next) => {
  try {
    const centres = await ProcurementCentre.find({ active: true }).sort({ name: 1 });
    res.json({ centres });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const c = await ProcurementCentre.findById(req.params.id);
    if (!c) return res.status(404).json({ error: 'Centre not found' });
    res.json({ centre: c });
  } catch (e) { next(e); }
});

// admin creates a centre
router.post('/', requireAuth, requireRole('admin', 'superadmin', 'officer'), async (req, res, next) => {
  try {
    const c = await ProcurementCentre.create(req.body);
    res.json({ centre: c });
  } catch (e) { next(e); }
});

router.put('/:id', requireAuth, requireRole('admin', 'superadmin'), async (req, res, next) => {
  try {
    const c = await ProcurementCentre.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ centre: c });
  } catch (e) { next(e); }
});

module.exports = router;
