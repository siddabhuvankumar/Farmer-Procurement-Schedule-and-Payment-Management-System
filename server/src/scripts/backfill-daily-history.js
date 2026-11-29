require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const ProcurementCentre = require('../models/ProcurementCentre');
const Slot = require('../models/Slot');
const { refreshDailyHistory } = require('../services/dailyHistory');

(async () => {
  try {
    await connectDB();
    const centres = await ProcurementCentre.find().select('_id name');
    let refreshed = 0;
    for (const centre of centres) {
      const dates = await Slot.distinct('date', { centre: centre._id });
      for (const date of dates) {
        const record = await refreshDailyHistory(centre._id, date);
        if (record) refreshed += 1;
      }
    }
    console.log(`[history] Backfill complete. Daily summary records created/updated: ${refreshed}`);
  } catch (error) {
    console.error('[history] Backfill failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
