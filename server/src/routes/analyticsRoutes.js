const router = require('express').Router();
const Booking = require('../models/Booking');
const Procurement = require('../models/Procurement');
const Slot = require('../models/Slot');
const ProcurementCentre = require('../models/ProcurementCentre');
const { requireAuth, requireRole } = require('../middleware/auth');
const axios = require('axios');

const AI_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';

// public stats summary (today)
router.get('/summary', async (req, res, next) => {
  try {
    const centres = await ProcurementCentre.countDocuments({ active: true });
    const today = new Date().toISOString().slice(0, 10);
    const todaySlots = await Slot.countDocuments({ date: today });
    const todayBookings = await Booking.countDocuments({
      createdAt: { $gte: new Date(today) },
    });
    const todayProcs = await Procurement.countDocuments({
      recordedAt: { $gte: new Date(today) },
    });
    res.json({ centres, todaySlots, todayBookings, todayProcs });
  } catch (e) { next(e); }
});

// centre stats for an admin
router.get('/centre/:centreId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const centreId = req.params.centreId;
    const today = new Date().toISOString().slice(0, 10);
    const todaysSlots = await Slot.find({ centre: centreId, date: today });
    const todaysBookings = await Booking.find({
      centre: centreId,
      createdAt: { $gte: new Date(today) },
    });
    const summary = {
      total: todaysBookings.length,
      waiting: todaysBookings.filter(b => b.status === 'waiting').length,
      processing: todaysBookings.filter(b => b.status === 'processing').length,
      completed: todaysBookings.filter(b => b.status === 'completed').length,
      cancelled: todaysBookings.filter(b => b.status === 'cancelled').length,
      slots: todaysSlots.length,
    };
    res.json({ summary });
  } catch (e) { next(e); }
});

// ask AI to forecast tomorrow's workload for a centre
router.get('/forecast/:centreId', requireAuth, requireRole('officer', 'admin', 'superadmin'), async (req, res, next) => {
  try {
    const r = await axios.post(`${AI_URL}/forecast-demand`, {
      centreId: req.params.centreId,
    }, { timeout: 3000 });
    res.json(r.data);
  } catch (e) {
    res.status(503).json({ error: 'AI service unavailable', detail: e.message });
  }
});

module.exports = router;
