# Online Study Server

Socket.IO server cho nền tảng học trực tuyến với hỗ trợ WebRTC signaling, whiteboard collaboration và chat.

## Tính năng

- 🔗 **WebRTC Signaling**: Xử lý kết nối peer-to-peer cho video call
- 🎨 **Whiteboard Collaboration**: Đồng bộ hóa các hành động trên bảng trắng
- 💬 **Real-time Chat**: Chat trực tiếp trong lớp học
- 👥 **Room Management**: Quản lý phòng học và người tham gia
- 📹 **Video State Sync**: Đồng bộ trạng thái video/audio giữa các user

## Cài đặt

```bash
cd server
npm install
```

## Chạy server

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

Server sẽ chạy trên port 3001 (hoặc PORT environment variable).

## API Endpoints

- `GET /health` - Health check
- `GET /rooms/:roomId` - Thông tin phòng học

## Socket.IO Events

### Client → Server
- `join-room` - Tham gia phòng học
- `leave-room` - Rời khỏi phòng học
- `webrtc-signal` - Gửi WebRTC signal
- `video-state-change` - Thay đổi trạng thái video/audio
- `chat-message` - Gửi tin nhắn chat
- `whiteboard-action` - Hành động trên whiteboard

### Server → Client
- `room-state-update` - Cập nhật trạng thái phòng
- `user-joined` - Có user mới tham gia
- `user-left` - User rời khỏi phòng
- `webrtc-signal` - Nhận WebRTC signal
- `video-state-change` - Thay đổi trạng thái video của user khác
- `chat-message` - Nhận tin nhắn chat
- `whiteboard-action` - Nhận hành động whiteboard

## Cấu hình CORS

Server được cấu hình để chấp nhận kết nối từ:
- http://localhost:5173
- http://127.0.0.1:5173  
- http://sr-pacific.vn
- https://sr-pacific.vn

## Troubleshooting

### Kiểm tra server đang chạy
```bash
curl http://localhost:3001/health
```

### Kiểm tra thông tin phòng
```bash
curl http://localhost:3001/rooms/classroom-123
```

### Debug logs
Server sẽ log các events quan trọng:
- User connect/disconnect
- Room join/leave
- WebRTC signaling
- Chat messages
- Whiteboard actions
