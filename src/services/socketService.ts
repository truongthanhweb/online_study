import { io, Socket } from 'socket.io-client';
import type { WhiteboardAction, ChatMessage, VideoParticipant, RoomState } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private roomId: string | null = null;

  connect(serverUrl?: string) {
    // Auto-detect server URL based on current location
    const defaultUrl = window.location.hostname === 'localhost' 
      ? 'http://localhost:3001'
      : `${window.location.protocol}//${window.location.hostname}:3001`;
    
    this.socket = io(serverUrl || defaultUrl, {
      transports: ['polling', 'websocket'], // Try polling first for mobile compatibility
      forceNew: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      timeout: 60000,
      upgrade: true,
      rememberUpgrade: false
    });

    this.socket.on('connect', () => {
      console.log('Đã kết nối Socket.IO:', this.socket?.id);
      console.log('Transport:', this.socket?.io.engine.transport.name);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Lỗi kết nối Socket.IO:', error);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Đã ngắt kết nối Socket.IO:', reason);
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('Đã kết nối lại Socket.IO, lần thử:', attemptNumber);
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Room management
  joinRoom(roomId: string, user: { id: string; name: string; role: string }) {
    if (!this.socket) return;
    
    this.roomId = roomId;
    this.socket.emit('join-room', { roomId, user });
  }

  leaveRoom() {
    if (!this.socket || !this.roomId) return;
    
    this.socket.emit('leave-room', { roomId: this.roomId });
    this.roomId = null;
  }

  // Whiteboard events
  sendWhiteboardAction(action: WhiteboardAction) {
    if (!this.socket || !this.roomId) return;
    
    this.socket.emit('whiteboard-action', {
      roomId: this.roomId,
      action
    });
  }

  onWhiteboardAction(callback: (action: WhiteboardAction) => void) {
    if (!this.socket) return;
    
    this.socket.on('whiteboard-action', callback);
  }

  // Chat events
  sendChatMessage(message: ChatMessage) {
    if (!this.socket || !this.roomId) return;
    
    this.socket.emit('chat-message', {
      roomId: this.roomId,
      message
    });
  }

  onChatMessage(callback: (message: ChatMessage) => void) {
    if (!this.socket) return;
    
    this.socket.on('chat-message', callback);
  }

  // Video call events
  sendVideoState(videoState: { isVideoOn: boolean; isAudioOn: boolean; isHandRaised: boolean }) {
    if (!this.socket || !this.roomId) return;
    
    this.socket.emit('video-state-change', {
      roomId: this.roomId,
      videoState
    });
  }

  onVideoStateChange(callback: (data: { userId: string; videoState: any }) => void) {
    if (!this.socket) return;
    
    this.socket.on('video-state-change', callback);
  }

  // WebRTC signaling
  sendSignal(targetUserId: string, signal: any) {
    if (!this.socket || !this.roomId) return;
    
    this.socket.emit('webrtc-signal', {
      roomId: this.roomId,
      targetUserId,
      signal
    });
  }

  onSignal(callback: (data: { fromUserId: string; signal: any }) => void) {
    if (!this.socket) return;
    
    this.socket.on('webrtc-signal', callback);
  }

  // Room state events
  onRoomStateUpdate(callback: (roomState: RoomState) => void) {
    if (!this.socket) return;
    
    this.socket.on('room-state-update', callback);
  }

  onUserJoined(callback: (user: VideoParticipant) => void) {
    if (!this.socket) return;
    
    this.socket.on('user-joined', callback);
  }

  onUserLeft(callback: (userId: string) => void) {
    if (!this.socket) return;
    
    this.socket.on('user-left', callback);
  }

  // Utility methods
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  getCurrentRoomId(): string | null {
    return this.roomId;
  }
}

// Export singleton instance
export const socketService = new SocketService();
export default socketService;
