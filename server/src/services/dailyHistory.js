const History = require('../models/History');
const Procurement = require('../models/Procurement');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');

// Refresh one centre/day AI summary from completed procurement records.
async function refreshDailyHistory(centreId, date) {
  if (!centreId || !date) return null;
  const dayBookings = await Booking.find({ centre: centreId }).select('_id farmer crop slot');
  const slotIds = dayBookings.map(item => item.slot).filter(Boolean);
  const slots = await Slot.find({ _id: { $in: slotIds }, date }).select('_id');
  const matchingSlotIds = new Set(slots.map(item => String(item._id)));
  const bookings = dayBookings.filter(item => matchingSlotIds.has(String(item.slot)));
  if (!bookings.length) return null;
  const bookingById = new Map(bookings.map(item => [String(item._id), item]));
  const procurements = await Procurement.find({ booking: { $in: bookings.map(item => item._id) }, status: { $in: ['PAID', 'PROCUREMENT_COMPLETED'] } }).select('booking actualWeight createdAt completedAt crop');
  if (!procurements.length) return null;
  const farmerIds = new Set();
  let totalQtyKg = 0;
  let totalMinutes = 0;
  let timedCount = 0;
  const cropCounts = new Map();
  for (const item of procurements) {
    const booking = bookingById.get(String(item.booking));
    if (booking?.farmer) farmerIds.add(String(booking.farmer));
    totalQtyKg += Number(item.actualWeight) || 0;
    const crop = item.crop || booking?.crop || 'Unknown';
    cropCounts.set(crop, (cropCounts.get(crop) || 0) + 1);
    if (item.completedAt && item.createdAt) {
      totalMinutes += Math.max(0, (new Date(item.completedAt) - new Date(item.createdAt)) / 60000);
      timedCount += 1;
    }
  }
  const dominantCrop = [...cropCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  const [year, month, day] = date.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return History.findOneAndUpdate(
    { centre: centreId, date },
    { $set: {
      dayOfWeek: dateObj.getUTCDay(), month,
      farmers: farmerIds.size,
      totalQtyKg,
      avgProcessingMin: timedCount ? totalMinutes / timedCount : 0,
      dominantCrop
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

module.exports = { refreshDailyHistory };
