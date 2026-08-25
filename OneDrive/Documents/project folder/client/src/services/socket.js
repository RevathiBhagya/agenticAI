import { io } from 'socket.io-client';

let socket = null;

export function getSocket() {
  if (typeof window === 'undefined') return null;

  if (!socket) {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
    socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('⚡ Connected to Agentflow Socket.IO server:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('🔌 Disconnected from Socket.IO server.');
    });
  }

  return socket;
}

export function subscribeToExecution(executionId, onAgentEvent, onStatusUpdate) {
  const s = getSocket();
  if (!s || !executionId) return () => {};

  s.emit('join:execution', executionId);

  const handleEvent = (data) => {
    if (data.executionId === executionId && onAgentEvent) {
      onAgentEvent(data);
    }
  };

  const handleUpdate = (data) => {
    if (data.executionId === executionId && onStatusUpdate) {
      onStatusUpdate(data);
    }
  };

  s.on('agent:event', handleEvent);
  s.on('execution:update', handleUpdate);

  return () => {
    s.emit('leave:execution', executionId);
    s.off('agent:event', handleEvent);
    s.off('execution:update', handleUpdate);
  };
}

export function subscribeToUserNotifications(userId, onNotification) {
  const s = getSocket();
  if (!s || !userId) return () => {};

  s.emit('join:user', userId);

  const handleNotif = (notif) => {
    if (onNotification) onNotification(notif);
  };

  s.on('notification:new', handleNotif);
  s.on('notifications:broadcast', handleNotif);

  return () => {
    s.off('notification:new', handleNotif);
    s.off('notifications:broadcast', handleNotif);
  };
}
