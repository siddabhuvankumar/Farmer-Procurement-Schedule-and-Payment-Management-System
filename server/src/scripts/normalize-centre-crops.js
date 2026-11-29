require('dotenv').config();
const mongoose = require('mongoose');
const ProcurementCentre = require('../models/ProcurementCentre');

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) throw new Error('Set MONGO_URI in server/.env before running this migration.');
  await mongoose.connect(uri);
  const centres = await ProcurementCentre.find({});
  let updated = 0;
  for (const centre of centres) {
    const normalized = [...new Set((centre.cropsAccepted || []).flatMap(value => String(value || '').split(',')).map(value => value.trim()).filter(Boolean))];
    const current = centre.cropsAccepted || [];
    if (JSON.stringify(current) !== JSON.stringify(normalized)) {
      centre.cropsAccepted = normalized;
      await centre.save();
      updated++;
    }
  }
  console.log(`Crop normalization complete. Checked ${centres.length} centres; updated ${updated}.`);
  await mongoose.disconnect();
}
main().catch(async error => { console.error(error); await mongoose.disconnect().catch(() => {}); process.exit(1); });
