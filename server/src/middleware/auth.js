const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');
const ProcurementCentre = require('../models/ProcurementCentre');
const Organization = require('../models/Organization');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Missing token' });

    // Special Bypass for Static Super Admin
    if (token === 'static-super-admin-token') {
      req.user = {
        _id: 'super-admin-static',
        name: 'Super Admin',
        role: 'super_admin',
        status: 'active'
      };
      attachAuditCapture(req, res);
      return next();
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ error: 'Invalid user' });
    req.user = user;
    if (user.role !== 'super_admin' && user.organizationId) {
      const organization = await Organization.findById(user.organizationId).select('status blockMode blockExpiresAt name');
      if (!organization || organization.status !== 'active') return res.status(403).json({ error: 'Your organization is not active. Contact the Super Admin.' });
      const blocked = organization.blockMode === 'permanent' || (organization.blockMode === 'temporary' && organization.blockExpiresAt && organization.blockExpiresAt > new Date());
      if (blocked) return res.status(403).json({ error: `Your organization is blocked${organization.blockMode === 'temporary' ? ' until ' + organization.blockExpiresAt.toISOString() : ''}. Contact the Super Admin.` });
      if (organization.blockMode === 'temporary' && organization.blockExpiresAt && organization.blockExpiresAt <= new Date()) {
        await Organization.updateOne({ _id: organization._id, blockMode: 'temporary' }, { $set: { blockMode: 'none', blockExpiresAt: null, blockReason: '' } });
      }
    }
    attachAuditCapture(req, res);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}


function attachAuditCapture(req, res) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
  const actor = req.user;
  res.once('finish', () => {
    if (res.statusCode < 200 || res.statusCode >= 400) return;
    const body = req.body || {};
    const entityId = req.params?.id || body.bookingId || body.procurementId || body.slotId || body.tokenId || null;
    (async () => {
      const centreId = actor.centre || body.centreId || body.centre || null;
      let organizationId = actor.organizationId;
      if (!organizationId && centreId && mongoose.isValidObjectId(centreId)) {
        organizationId = (await ProcurementCentre.findById(centreId).select('organizationId'))?.organizationId;
      }
      await AuditLog.create({
        actorId: mongoose.isValidObjectId(actor._id) ? actor._id : undefined,
        actorName: actor.name || 'Super Admin', actorRole: actor.role,
        organizationId,
        centreId,
        action: `${req.method} ${req.baseUrl}${req.route?.path || req.path}`,
        method: req.method, route: req.originalUrl,
        entityType: req.baseUrl.split('/').filter(Boolean).pop(),
        entityId: entityId ? String(entityId) : undefined,
        statusCode: res.statusCode, ipAddress: req.ip
      });
    })().catch(error => console.error('[audit] failed to record action:', error.message));
  });
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

    // New Security Rule: Admins must be 'active' to access dashboards
    if (req.user.role === 'admin' && req.user.status !== 'active') {
      return res.status(403).json({ error: 'Your account is pending Super Admin approval.' });
    }
    if (['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'].includes(req.user.role) && req.user.status !== 'active') {
      return res.status(403).json({ error: 'Your officer account is disabled. Contact your organization Admin.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireRole };
