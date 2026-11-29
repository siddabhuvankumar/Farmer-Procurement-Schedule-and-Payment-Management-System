const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken, requireAuth } = require('../middleware/auth');
const { notifySuperAdmins } = require('../services/notifications');
const Organization = require('../models/Organization');

router.post('/register', async (req, res, next) => {
  try {
    const { name, phone, password, role, village, district, state, landSize, orgName, orgCode, orgContact } = req.body;
    if (!name || !phone || !password) return res.status(400).json({ error: 'name, phone, password required' });

    const exists = await User.findOne({ phone });
    if (exists) return res.status(409).json({ error: 'Phone already registered' });

    const hash = await bcrypt.hash(password, 10);

    // 1. Create the User first
    const user = await User.create({
      name, phone, password: hash, role: role || 'farmer',
      village, district, state, landSize,
    });

    // 2. If they are an admin, create the organization and link it
    if (role === 'admin') {
      if (!orgName || !orgCode || !orgContact) {
        // If they missed org details, we can't just delete the user easily,
        // but for this flow, we require them.
        return res.status(400).json({ error: 'Organization details required for admin registration' });
      }

      const Organization = require('../models/Organization');
      const org = await Organization.create({
        name: orgName,
        code: orgCode,
        contactPerson: orgContact,
        phone: phone,
        district: district,
        state: state,
        status: 'pending',
        createdBy: user._id // Now we have the user ID!
      });

      // 3. Update the user to link to the organization
      user.organizationId = org._id;
      await user.save();
      await notifySuperAdmins({ type: 'ORG_REGISTERED', title: 'New organization registration', message: `${org.name} has registered and is awaiting approval.`, relatedEntityType: 'Organization', relatedEntityId: org._id, organizationId: org._id });
    }

    const token = signToken(user);
    res.json({ token, user: sanitize(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    const user = await User.findOne({ phone });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.role !== 'super_admin' && user.organizationId) {
      const org = await Organization.findById(user.organizationId).select('status blockMode blockExpiresAt');
      if (!org || org.status !== 'active') return res.status(403).json({ error: 'Your organization is not approved or active.' });
      const isBlocked = org.blockMode === 'permanent' || (org.blockMode === 'temporary' && org.blockExpiresAt && org.blockExpiresAt > new Date());
      if (isBlocked) return res.status(403).json({ error: `Your organization is blocked${org.blockMode === 'temporary' ? ' until ' + org.blockExpiresAt.toISOString() : ''}. Contact the Super Admin.` });
      if (org.blockMode === 'temporary' && org.blockExpiresAt && org.blockExpiresAt <= new Date()) {
        await Organization.updateOne({ _id: org._id, blockMode: 'temporary' }, { $set: { blockMode: 'none', blockExpiresAt: null, blockReason: '' } });
      }
    }
    const token = signToken(user);
    res.json({ token, user: sanitize(user) });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitize(req.user) });
});

function sanitize(u) {
  const o = u.toObject();
  delete o.password;
  return o;
}

module.exports = router;
