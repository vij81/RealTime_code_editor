// Room user tracking: Map<roomId, Map<socketId, { socketId, userId, username }>>
const roomUsersMap = new Map();

const initSocketIO = (io) => {
  io.on('connection', (socket) => {
    // console.log(`[Socket] Connected: ${socket.id}`);

    // Join room event
    socket.on('join-room', ({ roomId, userId, username }) => {
      if (!roomId || !username) return;

      const strRoomId = String(roomId);
      socket.data.roomId = strRoomId;
      socket.data.userId = userId;
      socket.data.username = username;

      socket.join(strRoomId);

      // Track active room members
      if (!roomUsersMap.has(strRoomId)) {
        roomUsersMap.set(strRoomId, new Map());
      }
      roomUsersMap.get(strRoomId).set(socket.id, {
        socketId: socket.id,
        userId: userId,
        username: username,
      });

      const currentUsers = Array.from(roomUsersMap.get(strRoomId).values());

      // Send full user list to all clients in the room
      io.to(strRoomId).emit('room-users', currentUsers);

      // Notify others in the room
      socket.to(strRoomId).emit('user-joined', {
        userId,
        username,
        socketId: socket.id,
      });
    });

    // Code change event (debounced broadcast to others in room)
    socket.on('code-change', ({ roomId, fileId, code }) => {
      if (!roomId || !fileId) return;
      const strRoomId = String(roomId);
      socket.to(strRoomId).emit('code-change', {
        fileId,
        code,
        senderSocketId: socket.id,
        username: socket.data.username,
      });
    });

    // File created event
    socket.on('file-created', ({ roomId, file }) => {
      if (!roomId || !file) return;
      const strRoomId = String(roomId);
      socket.to(strRoomId).emit('file-created', { file });
    });

    // File deleted event
    socket.on('file-deleted', ({ roomId, fileId }) => {
      if (!roomId || !fileId) return;
      const strRoomId = String(roomId);
      socket.to(strRoomId).emit('file-deleted', { fileId });
    });

    // Chat message event (uses authoritative socket.data.username)
    socket.on('chat-message', ({ roomId, message, timestamp }) => {
      if (!roomId || !message || message.trim() === '') return;
      const strRoomId = String(roomId);

      const chatPayload = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        roomId: strRoomId,
        userId: socket.data.userId,
        username: socket.data.username || 'Anonymous',
        message: message.trim(),
        timestamp: timestamp || new Date().toISOString(),
      };

      // Broadcast only to OTHERS so sender doesn't receive duplicate
      socket.to(strRoomId).emit('chat-message', chatPayload);
    });

    // Code execution broadcast
    socket.on('code-run', ({ roomId, result, fileName, language }) => {
      if (!roomId) return;
      const strRoomId = String(roomId);

      io.to(strRoomId).emit('code-run', {
        username: socket.data.username,
        result,
        fileName,
        language,
        timestamp: new Date().toISOString(),
      });
    });

    // AI Review Start broadcast (synchronize modal opening across room members)
    socket.on('ai-review-start', ({ roomId, fileName, requester }) => {
      if (!roomId) return;
      const strRoomId = String(roomId);
      socket.to(strRoomId).emit('ai-review-start', {
        fileName,
        requester: requester || socket.data.username || 'Collaborator',
      });
    });

    // AI Review Complete broadcast (synchronize generated review across room members)
    socket.on('ai-review-complete', ({ roomId, fileName, review, error, requester }) => {
      if (!roomId) return;
      const strRoomId = String(roomId);
      socket.to(strRoomId).emit('ai-review-complete', {
        fileName,
        review,
        error,
        requester: requester || socket.data.username || 'Collaborator',
      });
    });

    // Explicit leave room
    socket.on('leave-room', () => {
      handleLeave(socket, io);
    });

    // Disconnect event
    socket.on('disconnect', () => {
      handleLeave(socket, io);
    });
  });
};

const handleLeave = (socket, io) => {
  const roomId = socket.data.roomId;
  if (!roomId) return;

  const strRoomId = String(roomId);
  socket.leave(strRoomId);

  if (roomUsersMap.has(strRoomId)) {
    const userMap = roomUsersMap.get(strRoomId);
    userMap.delete(socket.id);

    if (userMap.size === 0) {
      roomUsersMap.delete(strRoomId);
    } else {
      const remainingUsers = Array.from(userMap.values());
      io.to(strRoomId).emit('room-users', remainingUsers);
      io.to(strRoomId).emit('user-left', {
        userId: socket.data.userId,
        username: socket.data.username,
        socketId: socket.id,
      });
    }
  }

  socket.data.roomId = null;
};

module.exports = {
  initSocketIO,
};
