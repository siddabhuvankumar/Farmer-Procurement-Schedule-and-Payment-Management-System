require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');

(async () => {
  try {
    await connectDB();
    await Booking.init();
    const cursor = Booking.find({ status: { $in: ['booked', 'waiting', 'processing', 'no_show'] } }).select('_id farmer centre slot crop activeSlotKey activeCropDayKey').cursor();
    let updated = 0;
    let conflicts = 0;
    for await (const booking of cursor) {
      const slot = await Slot.findById(booking.slot).select('date');
      if (!slot) continue;
      const update = {};
      if (!booking.activeSlotKey) update.activeSlotKey = `${booking.farmer}:${booking.slot}`;
      if (!booking.activeCropDayKey) update.activeCropDayKey = `${booking.farmer}:${booking.centre}:${slot.date}:${String(booking.crop || '').toLowerCase()}`;
      if (!Object.keys(update).length) continue;
      try {
        await Booking.updateOne({ _id: booking._id }, { $set: update });
        updated += 1;
      } catch (error) {
        if (error.code === 11000) { conflicts += 1; console.error(`[booking-key] active booking uniqueness conflict: booking ${booking._id}`); }
        else throw error;
      }
    }
    console.log(`[booking-key] Complete. Updated: ${updated}; duplicate conflicts requiring review: ${conflicts}`);
  } catch (error) {
    console.error('[booking-key] Backfill failed:', error.message);
    process.exitCode = 1;
  } finally { await mongoose.disconnect().catch(() => {}); }
})();
