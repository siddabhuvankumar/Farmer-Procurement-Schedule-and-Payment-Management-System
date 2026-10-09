// Simple in-process pub-sub used by route handlers to notify connected sockets.
let io = null;
function setIo(server) { io = server; }
function getIo() { return io; }

function emitQueue(centreId) {
  if (!io) return;
  io.to(`centre:${centreId}`).emit('queue:update', { centreId, at: new Date().toISOString() });
}
function emitBooking(bookingId) {
  if (!io) return;
  io.to(`booking:${bookingId}`).emit('booking:update', { bookingId, at: new Date().toISOString() });
}

module.exports = { setIo, getIo, emitQueue, emitBooking };
