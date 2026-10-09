const router = require('express').Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken, requireAuth } = require('../middleware/auth');

router.post('/register', async (req, res, next) => {
  try {
    const { name, phone, password, role, village, district, state, landSize } = req.body;
    if (!name || !phone || !password) return res.status(400).json({ error: 'name, phone, password required' });
    const exists = await User.findOne({ phone });
    if (exists) return res.status(409).json({ error: 'Phone already registered' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name, phone, password: hash, role: role || 'farmer',
      village, district, state, landSize,
    });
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
