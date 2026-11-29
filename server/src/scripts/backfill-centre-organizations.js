require('dotenv').config();
const mongoose = require('mongoose');
const ProcurementCentre = require('../models/ProcurementCentre');
const User = require('../models/User');
(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const centres = await ProcurementCentre.find({ $or: [{ organizationId: { $exists: false } }, { organizationId: null }] });
    let updated = 0, skipped = 0;
    for (const centre of centres) {
      let organizationId = null;
      if (centre.createdBy) { const creator = await User.findById(centre.createdBy).select('organizationId'); organizationId = creator?.organizationId || null; }
      if (!organizationId) {
        const assignedUsers = await User.find({ centre: centre._id, organizationId: { $exists: true, $ne: null } }).distinct('organizationId');
        if (assignedUsers.length === 1) organizationId = assignedUsers[0];
      }
      if (!organizationId) { skipped++; continue; }
      await ProcurementCentre.updateOne({ _id: centre._id }, { $set: { organizationId } });
      updated++;
    }
    console.log(`Centre organization backfill complete. Updated: ${updated}; skipped: ${skipped}.`);
  } catch (error) { console.error(error); process.exitCode = 1; }
  finally { await mongoose.disconnect(); }
})();
