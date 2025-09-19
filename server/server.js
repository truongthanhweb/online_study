const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.IO
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173", "http://sr-pacific.vn", "https://sr-pacific.vn"],
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['polling', 'websocket']
});

app.use(cors());
app.use(express.json());

// Store room states
const rooms = new Map();

// Helper function to get or create room
function getRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      participants: [],
      chatMessages: [],
      whiteboardActions: []
    });
  }
  return rooms.get(roomId);
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`✅ User connected: ${socket.id}`);

  // Join room
  socket.on('join-room', ({ roomId, user }) => {
    console.log(`👤 User ${user.name} (${user.role}) joining room ${roomId}`);
    
    socket.join(roomId);
    socket.userId = user.id;
    socket.roomId = roomId;
    
    const room = getRoom(roomId);
    
    // Add user to participants if not already present
    const existingParticipant = room.participants.find(p => p.id === user.id);
    if (!existingParticipant) {
      const participant = {
        id: user.id,
        name: user.name,
        role: user.role,
        socketId: socket.id,
        isVideoOn: true,
        isAudioOn: true,
        isHandRaised: false
      };
      
      room.participants.push(participant);
      
      // Notify others about new user
      socket.to(roomId).emit('user-joined', participant);
    }
    
    // Send current room state to the joining user
    socket.emit('room-state-update', {
      participants: room.participants,
      chatMessages: room.chatMessages,
      whiteboardActions: room.whiteboardActions
    });
    
    console.log(`📊 Room ${roomId} now has ${room.participants.length} participants`);
  });

  // Leave room
  socket.on('leave-room', ({ roomId }) => {
    console.log(`👋 User ${socket.userId} leaving room ${roomId}`);
    handleUserLeave(socket, roomId);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`❌ User disconnected: ${socket.id}`);
    if (socket.roomId) {
      handleUserLeave(socket, socket.roomId);
    }
  });

  // WebRTC signaling
  socket.on('webrtc-signal', ({ roomId, targetUserId, signal }) => {
    console.log(`📡 WebRTC signal from ${socket.userId} to ${targetUserId}`);
    
    const room = getRoom(roomId);
    const targetParticipant = room.participants.find(p => p.id === targetUserId);
    
    if (targetParticipant) {
      // Send signal to target user's socket
      io.to(targetParticipant.socketId).emit('webrtc-signal', {
        fromUserId: socket.userId,
        signal
      });
      console.log(`✅ Signal forwarded to ${targetUserId}`);
    } else {
      console.warn(`⚠️ Target user ${targetUserId} not found in room ${roomId}`);
    }
  });

  // Video state changes
  socket.on('video-state-change', ({ roomId, videoState }) => {
    console.log(`📹 Video state change from ${socket.userId}:`, videoState);
    
    const room = getRoom(roomId);
    const participant = room.participants.find(p => p.id === socket.userId);
    
    if (participant) {
      // Update participant state
      Object.assign(participant, videoState);
      
      // Broadcast to all users in room
      io.to(roomId).emit('video-state-change', {
        userId: socket.userId,
        videoState
      });
    }
  });

  // Chat messages
  socket.on('chat-message', ({ roomId, message }) => {
    console.log(`💬 Chat message in room ${roomId}:`, message.message);
    
    const room = getRoom(roomId);
    room.chatMessages.push(message);
    
    // Broadcast to all users in room
    io.to(roomId).emit('chat-message', message);
  });

  // Whiteboard actions
  socket.on('whiteboard-action', ({ roomId, action }) => {
    console.log(`🎨 Whiteboard action in room ${roomId}:`, action.type);
    
    const room = getRoom(roomId);
    room.whiteboardActions.push(action);
    
    // Broadcast to all users in room except sender
    socket.to(roomId).emit('whiteboard-action', action);
  });
});

// Helper function to handle user leaving
function handleUserLeave(socket, roomId) {
  const room = getRoom(roomId);
  const participantIndex = room.participants.findIndex(p => p.id === socket.userId);
  
  if (participantIndex !== -1) {
    room.participants.splice(participantIndex, 1);
    
    // Notify others about user leaving
    socket.to(roomId).emit('user-left', socket.userId);
    
    console.log(`📊 Room ${roomId} now has ${room.participants.length} participants`);
  }
  
  socket.leave(roomId);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    rooms: rooms.size,
    connections: io.engine.clientsCount
  });
});

// Get room info endpoint
app.get('/rooms/:roomId', (req, res) => {
  const room = rooms.get(req.params.roomId);
  if (room) {
    res.json({
      participants: room.participants.length,
      chatMessages: room.chatMessages.length,
      whiteboardActions: room.whiteboardActions.length
    });
  } else {
    res.status(404).json({ error: 'Room not found' });
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Socket.IO server running on port ${PORT}`);
  console.log(`📡 WebRTC signaling server ready`);
  console.log(`🎨 Whiteboard collaboration server ready`);
  console.log(`💬 Chat server ready`);
});

module.exports = { app, server, io };
