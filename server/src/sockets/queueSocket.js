const { setIo } = require('../realtime/bus');
const jwt = require('jsonwebtoken');

function initSocket(server) {
  const io = require('socket.io')(server, { cors: { origin: '*' } });
  setIo(io);

  io.on('connection', (socket) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try { const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret'); socket.join(`user:${payload.id}`); }
      catch (_) { /* REST notification polling remains available if the token is stale. */ }
    }
    socket.on('subscribe:centre', (centreId) => {
      socket.join(`centre:${centreId}`);
    });
    socket.on('subscribe:booking', (bookingId) => {
      socket.join(`booking:${bookingId}`);
    });
  });

  console.log('[socket] io ready');
  return io;
}

module.exports = { initSocket };
