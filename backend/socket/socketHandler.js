const User = require('../models/User');

// Keeps track of which userId is connected on which socket id,
// so we know where to deliver private messages and who is online.
const onlineUsers = new Map(); // userId -> socketId

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Client sends their userId right after connecting (after login)
    socket.on('user-online', async (userId) => {
      onlineUsers.set(userId, socket.id);
      socket.userId = userId;

      await User.findByIdAndUpdate(userId, { isOnline: true });

      // Broadcast the updated online users list to everyone
      io.emit('online-users', Array.from(onlineUsers.keys()));
    });

    // Client joins a group's "room" so group messages can be broadcast to only its members
    socket.on('join-group', (groupId) => {
      socket.join(groupId);
    });

    // Handles both group and one-to-one messages.
    // Expects: { message, groupId OR receiverId }
    socket.on('send-message', ({ message, groupId, receiverId }) => {
      if (groupId) {
        // Broadcast to everyone in the group room except the sender
        socket.to(groupId).emit('receive-message', message);
      } else if (receiverId) {
        // Deliver directly to the receiver's socket, if they are online
        const receiverSocketId = onlineUsers.get(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit('receive-message', message);
        }
      }
    });

    // Cleans up on disconnect and updates online status for everyone else
    socket.on('disconnect', async () => {
      if (socket.userId) {
        onlineUsers.delete(socket.userId);
        await User.findByIdAndUpdate(socket.userId, { isOnline: false });
        io.emit('online-users', Array.from(onlineUsers.keys()));
      }
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketHandler;
