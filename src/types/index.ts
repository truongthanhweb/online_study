export type UserRole = 'super_admin' | 'teacher' | 'student' | 'observer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Classroom {
  id: string;
  name: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  startTime: string;
  endTime: string;
  status: 'upcoming' | 'live' | 'ended';
  participantCount: number;
  maxParticipants: number;
}

export interface VideoParticipant {
  id: string;
  name: string;
  role: UserRole;
  isVideoOn: boolean;
  isAudioOn: boolean;
  isHandRaised: boolean;
}

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface DrawingPath {
  id: string;
  points: DrawingPoint[];
  color: string;
  width: number;
  tool: 'pen' | 'eraser';
  userId: string;
  timestamp: number;
}

export interface WhiteboardAction {
  id: string;
  type: 'draw' | 'erase' | 'clear' | 'undo';
  data: DrawingPath | null;
  timestamp: number;
  userId: string;
  userName: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  message: string;
  time: string;
  role: UserRole;
  userId: string;
}

export interface PeerConnection {
  peerId: string;
  peer: any;
  stream?: MediaStream;
}

export interface RoomState {
  participants: VideoParticipant[];
  whiteboardActions: WhiteboardAction[];
  chatMessages: ChatMessage[];
}
