# Online Study Backend Server

Backend server cho ứng dụng học trực tuyến với Socket.IO hỗ trợ:
- 📝 Whiteboard realtime (vẽ bảng trắng)
- 💬 Chat realtime
- 📹 Video call signaling (WebRTC)
- 👥 Room management

## Cài đặt và chạy

### 1. Cài đặt dependencies
```bash
cd backend
npm install
```

### 2. Chạy server
```bash
# Development mode (với nodemon)
npm run dev

# Production mode
npm start
```

Server sẽ chạy trên port 3001: `http://localhost:3001`

## API Endpoints

- `GET /health` - Kiểm tra trạng thái server
- `GET /rooms/:roomId` - Lấy thông tin phòng học

## Socket.IO Events

### Client → Server
- `join-room` - Tham gia phòng học
- `leave-room` - Rời phòng học
- `whiteboard-action` - Hành động trên bảng trắng
- `chat-message` - Gửi tin nhắn chat
- `video-state-change` - Thay đổi trạng thái video/audio
- `webrtc-signal` - WebRTC signaling cho video call

### Server → Client
- `room-state-update` - Cập nhật trạng thái phòng
- `user-joined` - Người dùng mới tham gia
- `user-left` - Người dùng rời phòng
- `participants-update` - Cập nhật danh sách người tham gia
- `whiteboard-action` - Hành động bảng trắng từ người khác
- `chat-message` - Tin nhắn chat mới
- `video-state-change` - Thay đổi trạng thái video của người khác
- `webrtc-signal` - WebRTC signal từ người khác

## Tính năng

### 🎨 Whiteboard Realtime
- Chỉ giáo viên mới có thể vẽ
- Học sinh và người quan sát xem realtime
- Hỗ trợ pen, eraser, clear, undo
- Đồng bộ màu sắc và độ dày nét vẽ

### 💬 Chat Realtime
- Chat theo phòng học
- Hiển thị role của người gửi
- Lưu trữ 500 tin nhắn gần nhất

### 📹 Video Call
- WebRTC signaling server
- Quản lý trạng thái video/audio
- Hỗ trợ tính năng giơ tay

### 👥 Room Management
- Tự động tạo phòng khi có người tham gia đầu tiên
- Tự động xóa phòng khi không còn ai
- Quản lý danh sách người tham gia
- Phân quyền theo role (teacher, student, observer, super_admin)

## Cấu trúc dữ liệu

### Room
```javascript
{
  id: string,
  participants: Map<userId, participant>,
  whiteboardActions: Array<WhiteboardAction>,
  chatMessages: Array<ChatMessage>,
  createdAt: Date
}
```

### Participant
```javascript
{
  id: string,
  name: string,
  role: 'teacher' | 'student' | 'observer' | 'super_admin',
  socketId: string,
  isVideoOn: boolean,
  isAudioOn: boolean,
  isHandRaised: boolean,
  joinedAt: Date
}
```

## Lưu ý
- Dữ liệu được lưu trong memory (RAM)
- Trong production nên sử dụng Redis hoặc database
- Server hỗ trợ CORS cho frontend chạy trên port 5173 (Vite default)
