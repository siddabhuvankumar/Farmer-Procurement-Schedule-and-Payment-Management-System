const { setIo } = require('../realtime/bus');

function initSocket(server) {
  const io = require('socket.io')(server, { cors: { origin: '*' } });
  setIo(io);

  io.on('connection', (socket) => {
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
