const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.IO
const io = socketIo(server, {
  cors: {
    origin: "*", // Allow all origins for development
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json());

// Store room data in memory (in production, use Redis or database)
const rooms = new Map();
const users = new Map();

// Room data structure
class Room {
  constructor(id) {
    this.id = id;
    this.participants = new Map();
    this.whiteboardActions = [];
    this.chatMessages = [];
    this.createdAt = new Date();
  }

  addParticipant(user) {
    this.participants.set(user.id, {
      ...user,
      socketId: user.socketId,
      isVideoOn: false,
      isAudioOn: false,
      isHandRaised: false,
      joinedAt: new Date()
    });
  }

  removeParticipant(userId) {
    this.participants.delete(userId);
  }

  getParticipants() {
    return Array.from(this.participants.values());
  }

  addWhiteboardAction(action) {
    this.whiteboardActions.push(action);
    // Keep only last 1000 actions to prevent memory issues
    if (this.whiteboardActions.length > 1000) {
      this.whiteboardActions = this.whiteboardActions.slice(-1000);
    }
  }

  addChatMessage(message) {
    this.chatMessages.push(message);
    // Keep only last 500 messages
    if (this.chatMessages.length > 500) {
      this.chatMessages = this.chatMessages.slice(-500);
    }
  }

  clearWhiteboard() {
    this.whiteboardActions = [];
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join room
  socket.on('join-room', ({ roomId, user }) => {
    try {
      // Create room if it doesn't exist
      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Room(roomId));
        console.log(`Created new room: ${roomId}`);
      }

      const room = rooms.get(roomId);
      const userWithSocket = { ...user, socketId: socket.id };
      
      // Add user to room and global users map
      room.addParticipant(userWithSocket);
      users.set(socket.id, { ...userWithSocket, roomId });

      // Join socket room
      socket.join(roomId);

      console.log(`User ${user.name} (${user.id}) joined room ${roomId}`);

      // Send current room state to the new user
      socket.emit('room-state-update', {
        participants: room.getParticipants(),
        whiteboardActions: room.whiteboardActions,
        chatMessages: room.chatMessages
      });

      // Notify other users in the room
      socket.to(roomId).emit('user-joined', {
        id: user.id,
        name: user.name,
        role: user.role,
        isVideoOn: false,
        isAudioOn: false,
        isHandRaised: false
      });

      // Send updated participants list to all users in room
      io.to(roomId).emit('participants-update', room.getParticipants());

    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Leave room
  socket.on('leave-room', ({ roomId }) => {
    handleUserLeave(socket, roomId);
  });

  // Whiteboard actions
  socket.on('whiteboard-action', ({ roomId, action }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const user = users.get(socket.id);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      // Only teachers can perform whiteboard actions
      if (user.role !== 'teacher' && user.role !== 'super_admin') {
        socket.emit('error', { message: 'Only teachers can use whiteboard' });
        return;
      }

      // Handle different action types
      switch (action.type) {
        case 'draw':
          room.addWhiteboardAction(action);
          break;
        case 'clear':
          room.clearWhiteboard();
          break;
        case 'undo':
          if (room.whiteboardActions.length > 0) {
            room.whiteboardActions.pop();
          }
          break;
      }

      // Broadcast to all users in room except sender
      socket.to(roomId).emit('whiteboard-action', action);
      
      console.log(`Whiteboard action ${action.type} by ${user.name} in room ${roomId}`);

    } catch (error) {
      console.error('Error handling whiteboard action:', error);
      socket.emit('error', { message: 'Failed to process whiteboard action' });
    }
  });

  // Chat messages
  socket.on('chat-message', ({ roomId, message }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const user = users.get(socket.id);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      const chatMessage = {
        ...message,
        id: uuidv4(),
        userId: user.id,
        sender: user.name,
        role: user.role,
        time: new Date().toISOString()
      };

      room.addChatMessage(chatMessage);

      // Broadcast to all users in room
      io.to(roomId).emit('chat-message', chatMessage);
      
      console.log(`Chat message from ${user.name} in room ${roomId}: ${message.message}`);

    } catch (error) {
      console.error('Error handling chat message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Video state changes
  socket.on('video-state-change', ({ roomId, videoState }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const user = users.get(socket.id);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      // Update user's video state in room
      const participant = room.participants.get(user.id);
      if (participant) {
        Object.assign(participant, videoState);
      }

      // Broadcast to other users in room
      socket.to(roomId).emit('video-state-change', {
        userId: user.id,
        videoState
      });

      // Send updated participants list
      io.to(roomId).emit('participants-update', room.getParticipants());

      console.log(`Video state change for ${user.name} in room ${roomId}:`, videoState);

    } catch (error) {
      console.error('Error handling video state change:', error);
      socket.emit('error', { message: 'Failed to update video state' });
    }
  });

  // WebRTC signaling
  socket.on('webrtc-signal', ({ roomId, targetUserId, signal }) => {
    try {
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      const user = users.get(socket.id);
      if (!user) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      // Find target user's socket
      const targetParticipant = room.participants.get(targetUserId);
      if (!targetParticipant) {
        socket.emit('error', { message: 'Target user not found' });
        return;
      }

      // Send signal to target user
      socket.to(targetParticipant.socketId).emit('webrtc-signal', {
        fromUserId: user.id,
        signal
      });

      console.log(`WebRTC signal from ${user.name} to ${targetParticipant.name} in room ${roomId}`);

    } catch (error) {
      console.error('Error handling WebRTC signal:', error);
      socket.emit('error', { message: 'Failed to send WebRTC signal' });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    
    const user = users.get(socket.id);
    if (user && user.roomId) {
      handleUserLeave(socket, user.roomId);
    }
  });

  // Helper function to handle user leaving
  function handleUserLeave(socket, roomId) {
    try {
      const room = rooms.get(roomId);
      const user = users.get(socket.id);

      if (room && user) {
        room.removeParticipant(user.id);
        users.delete(socket.id);

        // Notify other users
        socket.to(roomId).emit('user-left', user.id);
        socket.to(roomId).emit('participants-update', room.getParticipants());

        console.log(`User ${user.name} left room ${roomId}`);

        // Clean up empty rooms
        if (room.participants.size === 0) {
          rooms.delete(roomId);
          console.log(`Deleted empty room: ${roomId}`);
        }
      }

      socket.leave(roomId);
    } catch (error) {
      console.error('Error handling user leave:', error);
    }
  }
});

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    rooms: rooms.size,
    users: users.size
  });
});

// Get room info endpoint
app.get('/rooms/:roomId', (req, res) => {
  const { roomId } = req.params;
  const room = rooms.get(roomId);
  
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  res.json({
    id: room.id,
    participantCount: room.participants.size,
    participants: room.getParticipants().map(p => ({
      id: p.id,
      name: p.name,
      role: p.role,
      isVideoOn: p.isVideoOn,
      isAudioOn: p.isAudioOn,
      isHandRaised: p.isHandRaised
    })),
    createdAt: room.createdAt
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for connections`);
  console.log(`🌐 Local access: http://localhost:${PORT}`);
  console.log(`🌐 Network access: http://0.0.0.0:${PORT}`);
});

module.exports = { app, server, io };
