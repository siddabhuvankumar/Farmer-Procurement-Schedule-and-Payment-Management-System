require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');
const Procurement = require('../models/Procurement');
const History = require('../models/History');

(async () => {
  await connectDB();
  console.log('[seed] clearing collections');
  await Promise.all([
    User.deleteMany({}), ProcurementCentre.deleteMany({}), Slot.deleteMany({}),
    Booking.deleteMany({}), Procurement.deleteMany({}), History.deleteMany({}),
  ]);

  console.log('[seed] creating centres');
  const centres = await ProcurementCentre.insertMany([
    {
      name: 'Mandi A - Ludhiana',
      code: 'LDH-A',
      address: 'Focal Point, Ludhiana',
      district: 'Ludhiana', state: 'Punjab',
      cropsAccepted: ['Wheat', 'Paddy', 'Maize'],
      dailyCapacity: 100, slotDurationMin: 60,
      openTime: '08:00', closeTime: '14:00',
    },
    {
      name: 'Mandi B - Karnal',
      code: 'KRN-B',
      address: 'Karnal Grain Market',
      district: 'Karnal', state: 'Haryana',
      cropsAccepted: ['Wheat', 'Paddy', 'Mustard'],
      dailyCapacity: 80, slotDurationMin: 60,
      openTime: '08:00', closeTime: '13:00',
    },
    {
      name: 'Mandi C - Indore',
      code: 'IND-C',
      address: 'Indore Mandi',
      district: 'Indore', state: 'Madhya Pradesh',
      cropsAccepted: ['Wheat', 'Soybean', 'Maize'],
      dailyCapacity: 120, slotDurationMin: 60,
      openTime: '07:00', closeTime: '15:00',
    },
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);
  console.log('[seed] creating users');
  const farmer = await User.create({
    name: 'Ram Singh', phone: '9000000001', password: passwordHash, role: 'farmer',
    village: 'Sarabha', district: 'Ludhiana', state: 'Punjab', landSize: 5,
  });
  const officer = await User.create({
    name: 'Officer Singh', phone: '9000000002', password: passwordHash, role: 'officer',
    centre: centres[0]._id,
  });
  const admin = await User.create({
    name: 'Admin Kaur', phone: '9000000003', password: passwordHash, role: 'admin',
    centre: centres[0]._id,
  });
  const superadmin = await User.create({
    name: 'Super Admin', phone: '9000000004', password: passwordHash, role: 'superadmin',
  });

  console.log('[seed] generating slots for next 14 days at each centre');
  const today = new Date();
  for (const c of centres) {
    for (let d = 0; d < 14; d++) {
      const day = new Date(today);
      day.setDate(today.getDate() + d);
      const ymd = day.toISOString().slice(0, 10);
      const [oh, om] = c.openTime.split(':').map(Number);
      const [ch, cm] = c.closeTime.split(':').map(Number);
      let cur = oh * 60 + om;
      const end = ch * 60 + cm;
      const slotsPerDay = Math.floor((end - cur) / c.slotDurationMin);
      const perSlot = Math.max(1, Math.floor(c.dailyCapacity / slotsPerDay));
      while (cur + c.slotDurationMin <= end) {
        const startH = String(Math.floor(cur / 60)).padStart(2, '0');
        const startM = String(cur % 60).padStart(2, '0');
        const next = cur + c.slotDurationMin;
        const endH = String(Math.floor(next / 60)).padStart(2, '0');
        const endM = String(next % 60).padStart(2, '0');
        await Slot.create({
          centre: c._id,
          date: ymd,
          startTime: `${startH}:${startM}`,
          endTime: `${endH}:${endM}`,
          capacity: perSlot,
        });
        cur = next;
      }
    }
  }

  console.log('[seed] generating 60 days of history for AI training');
  for (const c of centres) {
    for (let d = 60; d >= 1; d--) {
      const day = new Date(today);
      day.setDate(today.getDate() - d);
      const ymd = day.toISOString().slice(0, 10);
      // simulate patterns: higher Mon-Thu, lower weekends
      const dow = day.getDay();
      const dowFactor = (dow === 0 || dow === 6) ? 0.5 : 1.0;
      const base = c.dailyCapacity * 0.85 * dowFactor;
      const farmers = Math.round(base + (Math.sin(d / 4) * 12) + (Math.random() * 8 - 4));
      const totalQty = farmers * (200 + Math.round(Math.random() * 100));
      const avgProc = 6 + Math.round(Math.random() * 4);
      await History.create({
        centre: c._id, date: ymd, dayOfWeek: dow, month: day.getMonth() + 1,
        farmers, totalQtyKg: totalQty, avgProcessingMin: avgProc,
        dominantCrop: c.cropsAccepted[0],
      });
    }
  }

  console.log('[seed] done');
  console.log('--- logins (password = password123) ---');
  console.log('  farmer     9000000001');
  console.log('  officer    9000000002');
  console.log('  admin      9000000003');
  console.log('  superadmin 9000000004');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
