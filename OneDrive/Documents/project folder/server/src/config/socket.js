const { Server } = require('socket.io');

let io = null;

function initSocket(httpServer, clientUrl) {
  io = new Server(httpServer, {
    cors: {
      origin: clientUrl || '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Join room for specific execution timeline
    socket.on('join:execution', (executionId) => {
      if (executionId) {
        socket.join(`execution:${executionId}`);
        console.log(`📡 Socket ${socket.id} joined room execution:${executionId}`);
      }
    });

    // Leave room
    socket.on('leave:execution', (executionId) => {
      if (executionId) {
        socket.leave(`execution:${executionId}`);
        console.log(`📡 Socket ${socket.id} left room execution:${executionId}`);
      }
    });

    // Join user channel for notifications
    socket.on('join:user', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`🔔 Socket ${socket.id} joined user notification room user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitAgentEvent(executionId, data) {
  if (io) {
    io.to(`execution:${executionId}`).emit('agent:event', data);
    // Also emit general execution status update
    io.to(`execution:${executionId}`).emit('execution:update', data);
    io.emit('executions:stream', data);
  }
}

function emitNotification(userId, notification) {
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notification);
    io.emit('notifications:broadcast', notification);
  }
}

module.exports = {
  initSocket,
  getIO,
  emitAgentEvent,
  emitNotification
};
