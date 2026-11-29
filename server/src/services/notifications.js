const Notification = require('../models/Notification');
const User = require('../models/User');
const ProcurementCentre = require('../models/ProcurementCentre');
const Booking = require('../models/Booking');
const Procurement = require('../models/Procurement');
const Payment = require('../models/Payment');
const { getIo } = require('../realtime/bus');

async function resolveRelatedOrganization(payload) {
  if (!payload?.relatedEntityId || !payload?.relatedEntityType) return null;
  try {
    let centreId = null;
    if (payload.relatedEntityType === 'Booking') centreId = (await Booking.findById(payload.relatedEntityId).select('centre'))?.centre;
    if (payload.relatedEntityType === 'Procurement') centreId = (await Procurement.findById(payload.relatedEntityId).select('centre'))?.centre;
    if (payload.relatedEntityType === 'Payment') centreId = (await Payment.findById(payload.relatedEntityId).select('centreId'))?.centreId;
    if (!centreId) return null;
    return (await ProcurementCentre.findById(centreId).select('organizationId'))?.organizationId || null;
  } catch (_) { return null; }
}

async function resolveRelatedCentre(payload) {
  if (!payload?.relatedEntityId || !payload?.relatedEntityType) return null;
  try {
    if (payload.relatedEntityType === 'Centre') return payload.relatedEntityId;
    if (payload.relatedEntityType === 'Booking') return (await Booking.findById(payload.relatedEntityId).select('centre'))?.centre || null;
    if (payload.relatedEntityType === 'Procurement') return (await Procurement.findById(payload.relatedEntityId).select('centre'))?.centre || null;
    if (payload.relatedEntityType === 'Payment') return (await Payment.findById(payload.relatedEntityId).select('centreId'))?.centreId || null;
  } catch (_) {}
  return null;
}

async function notifyUsers(userIds, payload) {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (!ids.length) return [];
  try {
    const recipients = await User.find({ _id: { $in: ids } }).select('_id organizationId');
    const relatedOrganizationId = await resolveRelatedOrganization(payload);
    const relatedCentreId = await resolveRelatedCentre(payload);
    const organizationByUser = new Map(recipients.map(user => [String(user._id), user.organizationId || relatedOrganizationId]));
    const docs = await Notification.insertMany(ids.map(userId => ({ userId, organizationId: organizationByUser.get(String(userId)), centreId: relatedCentreId, ...payload })));
    const io = getIo();
    if (io) docs.forEach(doc => io.to(`user:${doc.userId}`).emit('notification:new', { notification: doc }));
    return docs;
  } catch (error) {
    console.error('[notifications] failed to persist notification:', error.message);
    return [];
  }
}

async function notifyOrganizationAdmins(organizationId, payload) {
  if (!organizationId) return [];
  const admins = await User.find({ organizationId, role: 'admin', status: 'active' }).select('_id');
  return notifyUsers(admins.map(user => user._id), payload);
}

async function notifySuperAdmins(payload) {
  const admins = await User.find({ role: 'super_admin', status: 'active' }).select('_id');
  return notifyUsers(admins.map(user => user._id), { ...payload, organizationId: payload.organizationId || null });
}

async function notifyAdminsAtCentre(centreId, payload) {
  const centre = await ProcurementCentre.findById(centreId).select('organizationId');
  if (!centre?.organizationId) return [];
  return notifyOrganizationAdmins(centre.organizationId, payload);
}

async function notifyRoleAtCentre(centreId, role, payload) {
  const users = await User.find({ centre: centreId, role, status: 'active' }).select('_id');
  return notifyUsers(users.map(user => user._id), payload);
}

module.exports = { notifyUsers, notifyRoleAtCentre, notifyOrganizationAdmins, notifySuperAdmins, notifyAdminsAtCentre };
