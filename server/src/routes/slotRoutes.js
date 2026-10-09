const router = require('express').Router();
const ProcurementCentre = require('../models/ProcurementCentre');
const Slot = require('../models/Slot');
const { requireAuth, requireRole } = require('../middleware/auth');

// list slots for a centre on a given date (public)
router.get('/', async (req, res, next) => {
  try {
    const { centre, date } = req.query;
    if (!centre || !date) return res.status(400).json({ error: 'centre and date query required' });
    const slots = await Slot.find({ centre, date }).sort({ startTime: 1 });
    res.json({ slots });
  } catch (e) { next(e); }
});

// generate slots for a date range (admin)
router.post('/generate', requireAuth, requireRole('admin', 'superadmin', 'officer'), async (req, res, next) => {
  try {
    const { centreId, fromDate, days = 7, capacity } = req.body;
    const centre = await ProcurementCentre.findById(centreId);
    if (!centre) return res.status(404).json({ error: 'Centre not found' });

    const start = new Date(fromDate);
    const created = [];
    for (let d = 0; d < days; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + d);
      const ymd = day.toISOString().slice(0, 10);
      // build hourly slots between open/close
      const [oh, om] = centre.openTime.split(':').map(Number);
      const [ch, cm] = centre.closeTime.split(':').map(Number);
      let cur = oh * 60 + om;
      const end = ch * 60 + cm;
      while (cur + centre.slotDurationMin <= end) {
        const startH = String(Math.floor(cur / 60)).padStart(2, '0');
        const startM = String(cur % 60).padStart(2, '0');
        const next = cur + centre.slotDurationMin;
        const endH = String(Math.floor(next / 60)).padStart(2, '0');
        const endM = String(next % 60).padStart(2, '0');
        const startTime = `${startH}:${startM}`;
        const endTime = `${endH}:${endM}`;
        try {
          const s = await Slot.create({
            centre: centre._id,
            date: ymd,
            startTime,
            endTime,
            capacity: capacity || Math.max(1, Math.floor(centre.dailyCapacity / Math.max(1, Math.floor((end - cur) / centre.slotDurationMin)))),
          });
          created.push(s);
        } catch (_) { /* unique conflict – already exists */ }
        cur = next;
      }
    }
    res.json({ created: created.length });
  } catch (e) { next(e); }
});

module.exports = router;
