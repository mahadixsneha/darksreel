const User = require('../models/User');
const mongoose = require('mongoose');

const onlineUsers = new Map(); // userId → socketId

const initSocket = (io) => {
  io.on('connection', (socket) => {
    // Join own room on connect
    socket.on('join', async (userId) => {
      if (!userId || !mongoose.Types.ObjectId.isValid(userId)) return; // Fix: validate before DB call
      onlineUsers.set(userId, socket.id);
      socket.join(userId);
      await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });
      io.emit('user_online', { userId, isOnline: true });
    });

    // Typing indicator
    socket.on('typing', ({ conversationId, senderId }) => {
      socket.to(conversationId).emit('typing', { senderId });
    });

    socket.on('stop_typing', ({ conversationId }) => {
      socket.to(conversationId).emit('stop_typing');
    });

    // Mark messages read
    socket.on('message_read', ({ conversationId, readerId }) => {
      socket.to(conversationId).emit('message_read', { readerId });
    });

    // Disconnect
    socket.on('disconnect', async () => {
      let disconnectedUserId = null;
      for (const [uid, sid] of onlineUsers.entries()) {
        if (sid === socket.id) { disconnectedUserId = uid; onlineUsers.delete(uid); break; }
      }
      if (disconnectedUserId) {
        await User.findByIdAndUpdate(disconnectedUserId, { isOnline: false, lastSeen: new Date() });
        io.emit('user_online', { userId: disconnectedUserId, isOnline: false });
      }
    });
  });
};

module.exports = { initSocket, onlineUsers };
