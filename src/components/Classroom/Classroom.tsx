import React, { useState, useEffect, useRef } from 'react';
import type { User, VideoParticipant, ChatMessage } from '../../types';
import Whiteboard from '../Whiteboard/Whiteboard';
import Settings from '../Settings/Settings';
import { socketService } from '../../services/socketService';
import { webrtcService } from '../../services/webrtcService';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Hand, 
  MessageSquare, 
  Users, 
  PhoneOff,
  Maximize,
  Minimize,
  Settings as SettingsIcon
} from 'lucide-react';
import './Classroom.css';

interface ClassroomProps {
  user: User;
  classroomId: string;
  onLeaveClassroom: () => void;
}

const Classroom: React.FC<ClassroomProps> = ({ user, classroomId, onLeaveClassroom }) => {
  const [participants, setParticipants] = useState<VideoParticipant[]>([]);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [isWhiteboardExpanded, setIsWhiteboardExpanded] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [, setLocalVideoStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [showSettings, setShowSettings] = useState(false);
  const [needsMediaPermission, setNeedsMediaPermission] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

  const isTeacher = user.role === 'teacher';
  const isSuperAdmin = user.role === 'super_admin';

  // WebRTC initialization with mobile permission handling
  useEffect(() => {
    const initializeWebRTC = async () => {
      try {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        
        if (isMobile) {
          // On mobile, show permission request UI first
          setNeedsMediaPermission(true);
        } else {
          await webrtcService.initialize();
          const stream = webrtcService.getLocalStream();
          if (stream && localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
            localVideoRef.current.muted = true; // Mute local video
            setLocalVideoStream(stream);
          }
        }
      } catch (error) {
        console.error('Failed to initialize WebRTC:', error);
        setNeedsMediaPermission(true);
      }
    };

    initializeWebRTC();

    return () => {
      webrtcService.destroy();
    };
  }, []);

  // Socket connection and room management
  useEffect(() => {
    if (!socketService.isConnected()) {
      console.log('Socket not connected, waiting...');
      return;
    }

    // Join room
    socketService.joinRoom(classroomId, {
      id: user.id,
      name: user.name,
      role: user.role
    });

    // Handle WebRTC signaling
    socketService.onSignal(({ fromUserId, signal }) => {
      console.log('Received signal from:', fromUserId, signal);
      webrtcService.handleSignal(fromUserId, signal);
    });

    // Listen for room state updates
    socketService.onRoomStateUpdate((roomState) => {
      setParticipants(roomState.participants);
      setChatMessages(roomState.chatMessages);
      
      // Create peer connections with existing participants
      if (webrtcService.getLocalStream()) {
        roomState.participants.forEach((participant: VideoParticipant) => {
          if (participant.id !== user.id) {
            // Only create connection if we don't already have one
            if (!webrtcService.getAllPeers().has(participant.id)) {
              setTimeout(() => {
                createPeerConnection(participant.id, false);
              }, 1000);
            }
          }
        });
      } else {
        // If no local stream yet, wait for it to be initialized
        setTimeout(() => {
          if (webrtcService.getLocalStream()) {
            roomState.participants.forEach((participant: VideoParticipant) => {
              if (participant.id !== user.id && !webrtcService.getAllPeers().has(participant.id)) {
                createPeerConnection(participant.id, false);
              }
            });
          }
        }, 2000);
      }
    });

    // Listen for new participants
    socketService.onUserJoined((newUser) => {
      console.log('New user joined:', newUser);
      setParticipants(prev => {
        // Check if user already exists to avoid duplicates
        const exists = prev.some(p => p.id === newUser.id);
        return exists ? prev : [...prev, newUser];
      });
      
      // Create peer connection for new user (only if we have local stream and don't already have connection)
      if (newUser.id !== user.id && !webrtcService.getAllPeers().has(newUser.id)) {
        if (webrtcService.getLocalStream()) {
          setTimeout(() => {
            createPeerConnection(newUser.id, true); // We are the initiator for new users
          }, 500);
        } else {
          // Wait for local stream to be ready
          setTimeout(() => {
            if (webrtcService.getLocalStream() && !webrtcService.getAllPeers().has(newUser.id)) {
              createPeerConnection(newUser.id, true);
            }
          }, 1500);
        }
      }
    });

    // Listen for participants leaving
    socketService.onUserLeft((userId) => {
      setParticipants(prev => prev.filter(p => p.id !== userId));
      
      // Remove peer connection
      webrtcService.removePeer(userId);
      setRemoteStreams(prev => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
      });
    });

    // Listen for chat messages
    socketService.onChatMessage((message) => {
      setChatMessages(prev => [...prev, message]);
    });

    // Listen for video state changes
    socketService.onVideoStateChange(({ userId, videoState }) => {
      setParticipants(prev => 
        prev.map(p => 
          p.id === userId ? { ...p, ...videoState } : p
        )
      );
    });

    // Cleanup on unmount
    return () => {
      socketService.leaveRoom();
    };
  }, [classroomId, user, socketService.isConnected()]);

  // Create peer connection
  const createPeerConnection = async (peerId: string, isInitiator: boolean) => {
    try {
      // Check if peer already exists
      if (webrtcService.getAllPeers().has(peerId)) {
        console.log(`Peer connection already exists for ${peerId}`);
        return;
      }

      console.log(`Creating peer connection for ${peerId}, initiator: ${isInitiator}`);
      
      await webrtcService.createPeerConnection(
        peerId,
        isInitiator,
        (remoteStream) => {
          console.log(`✅ Received remote stream from ${peerId}:`, remoteStream);
          console.log(`Stream tracks:`, remoteStream.getTracks().map(t => `${t.kind}: ${t.enabled}`));
          
          // Handle remote stream
          setRemoteStreams(prev => {
            const newMap = new Map(prev);
            newMap.set(peerId, remoteStream);
            return newMap;
          });

          // Set remote stream immediately
          setTimeout(() => {
            const videoElement = remoteVideoRefs.current.get(peerId);
            if (videoElement) {
              console.log(`Setting video element for ${peerId}`);
              videoElement.srcObject = remoteStream;
              videoElement.muted = false; // Don't mute remote audio
              videoElement.volume = 1.0;
              videoElement.autoplay = true;
              videoElement.playsInline = true;
              
              // Force play with user interaction handling
              const playPromise = videoElement.play();
              if (playPromise !== undefined) {
                playPromise
                  .then(() => {
                    console.log(`✅ Video playing for ${peerId}`);
                  })
                  .catch(e => {
                    console.log(`⚠️ Auto-play prevented for ${peerId}:`, e);
                    // Try to play on next user interaction
                    document.addEventListener('click', () => {
                      videoElement.play().catch(console.error);
                    }, { once: true });
                  });
              }
            } else {
              console.warn(`❌ Video element not found for ${peerId}`);
            }
          }, 100);
        },
        () => {
          // Handle peer close
          console.log(`Peer ${peerId} closed connection`);
          setRemoteStreams(prev => {
            const newMap = new Map(prev);
            newMap.delete(peerId);
            return newMap;
          });
        }
      );

      console.log(`✅ Peer connection created for ${peerId}, initiator: ${isInitiator}`);
    } catch (error) {
      console.error(`❌ Failed to create peer connection for ${peerId}:`, error);
    }
  };

  const toggleVideo = () => {
    const newVideoState = !isVideoOn;
    setIsVideoOn(newVideoState);
    
    // Toggle video track in WebRTC
    webrtcService.toggleVideo(newVideoState);
    
    // Send video state to server
    socketService.sendVideoState({
      isVideoOn: newVideoState,
      isAudioOn,
      isHandRaised
    });
  };

  const toggleAudio = () => {
    const newAudioState = !isAudioOn;
    setIsAudioOn(newAudioState);
    
    console.log(`🎤 Toggling audio: ${newAudioState ? 'ON' : 'OFF'}`);
    
    // Toggle audio track in WebRTC
    webrtcService.toggleAudio(newAudioState);
    
    // Debug: Check if audio tracks exist and are enabled
    const stream = webrtcService.getLocalStream();
    if (stream) {
      const audioTracks = stream.getAudioTracks();
      console.log(`Audio tracks:`, audioTracks.map(t => `enabled: ${t.enabled}, readyState: ${t.readyState}`));
    }
    
    // Send audio state to server
    socketService.sendVideoState({
      isVideoOn,
      isAudioOn: newAudioState,
      isHandRaised
    });
  };

  const toggleHandRaise = () => {
    const newHandState = !isHandRaised;
    setIsHandRaised(newHandState);
    
    // Send hand raise state to server
    socketService.sendVideoState({
      isVideoOn,
      isAudioOn,
      isHandRaised: newHandState
    });
  };

  // Handle device changes from settings
  const handleDeviceChange = async (audioDeviceId: string, videoDeviceId: string) => {
    try {
      await webrtcService.switchDevices(audioDeviceId, videoDeviceId);
      const newStream = webrtcService.getLocalStream();
      setLocalVideoStream(newStream);
      
      if (localVideoRef.current && newStream) {
        localVideoRef.current.srcObject = newStream;
      }
    } catch (error) {
      console.error('Failed to switch devices:', error);
    }
  };

  // Handle start call
  const handleStartCall = async () => {
    try {
      console.log('🎬 Starting call...');
      
      // Force user interaction for mobile browsers
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        // Create a temporary audio context to trigger user gesture
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        await audioContext.resume();
        audioContext.close();
      }

      await webrtcService.initialize();
      const stream = webrtcService.getLocalStream();
      
      if (stream) {
        console.log('✅ Got local stream:', stream);
        console.log('📹 Video tracks:', stream.getVideoTracks().map(t => `${t.label}: enabled=${t.enabled}`));
        console.log('🎤 Audio tracks:', stream.getAudioTracks().map(t => `${t.label}: enabled=${t.enabled}`));
        
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.muted = true; // Mute local video to prevent feedback
          localVideoRef.current.play().catch(e => console.log('Auto-play prevented:', e));
        }
        setLocalVideoStream(stream);
      } else {
        console.error('❌ No local stream obtained');
      }
      
      setNeedsMediaPermission(false);
    } catch (error) {
      console.error('❌ Failed to start call:', error);
      // More specific error handling for mobile
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      if (errorMessage.includes('Permission denied') || errorMessage.includes('NotAllowedError')) {
        alert('Vui lòng cấp quyền truy cập camera và microphone trong cài đặt trình duyệt, sau đó tải lại trang.');
      } else if (errorMessage.includes('getUserMedia is not supported')) {
        alert('Trình duyệt không hỗ trợ camera/microphone qua HTTP. Vui lòng:\n1. Sử dụng HTTPS thay vì HTTP\n2. Hoặc truy cập qua localhost\n3. Hoặc cấu hình trình duyệt cho phép HTTP trên domain này');
      } else {
        alert(`Không thể truy cập camera/microphone: ${errorMessage}`);
      }
    }
  };

  // Handle background changes from settings
  const handleBackgroundChange = (background: string) => {
    const videoElement = localVideoRef.current;
    if (videoElement) {
      switch (background) {
        case 'blur':
          videoElement.style.filter = 'blur(5px)';
          break;
        case 'classroom':
          videoElement.style.background = '#4f46e5';
          break;
        case 'office':
          videoElement.style.background = '#059669';
          break;
        case 'home':
          videoElement.style.background = '#dc2626';
          break;
        case 'nature':
          videoElement.style.background = '#16a34a';
          break;
        default:
          videoElement.style.filter = 'none';
          videoElement.style.background = 'transparent';
      }
    }
  };

  const sendMessage = () => {
    if (newMessage.trim()) {
      const message: ChatMessage = {
        id: Date.now().toString(),
        sender: user.name,
        message: newMessage,
        time: new Date().toISOString(),
        role: user.role,
        userId: user.id
      };
      
      // Send message through socket
      socketService.sendChatMessage(message);
      setNewMessage('');
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'teacher': return '#059669';
      case 'student': return '#2563eb';
      case 'observer': return '#7c3aed';
      case 'super_admin': return '#dc2626';
      default: return '#6b7280';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'teacher': return 'GV';
      case 'student': return 'HS';
      case 'observer': return 'DG';
      case 'super_admin': return 'SA';
      default: return '';
    }
  };

  return (
    <div className="classroom">
      <div className="classroom-header">
        <div className="classroom-info">
          <h2>Toán học lớp 10A</h2>
          <span className="live-indicator">
            <div className="live-dot"></div>
            LIVE
          </span>
        </div>
        <div className="classroom-controls">
          <button 
            className={`control-button ${showParticipants ? 'active' : ''}`}
            onClick={() => setShowParticipants(!showParticipants)}
            title="Danh sách người tham gia"
          >
            <Users size={20} />
            <span>{participants.length}</span>
          </button>
          <button 
            className={`control-button ${showChat ? 'active' : ''}`}
            onClick={() => setShowChat(!showChat)}
            title="Chat"
          >
            <MessageSquare size={20} />
          </button>
          <button 
            className="control-button"
            onClick={() => setShowSettings(true)}
            title="Cài đặt"
          >
            <SettingsIcon size={20} />
          </button>
          <button 
            className="control-button"
            onClick={() => setIsWhiteboardExpanded(!isWhiteboardExpanded)}
            title={isWhiteboardExpanded ? 'Thu nhỏ bảng' : 'Mở rộng bảng'}
          >
            {isWhiteboardExpanded ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
          <button 
            className="leave-button"
            onClick={onLeaveClassroom}
            title="Rời khỏi lớp học"
          >
            <PhoneOff size={20} />
          </button>
        </div>
      </div>

      <div className="classroom-content">
        <div className={`video-section ${isWhiteboardExpanded ? 'minimized' : ''}`}>
          <div className="main-video">
            <div className="video-container">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="video-element"
              />
              {!isVideoOn && (
                <div className="video-off-indicator">
                  <VideoOff size={48} />
                </div>
              )}
              <div className="video-overlay">
                <span className="participant-name">{user.name} ({isTeacher ? 'Giáo viên' : user.role === 'student' ? 'Học sinh' : 'Quan sát'})</span>
                <div className="video-controls">
                  {isVideoOn ? <Video size={16} color="white" /> : <VideoOff size={16} color="#dc2626" />}
                  {isAudioOn ? <Mic size={16} color="white" /> : <MicOff size={16} color="#dc2626" />}
                </div>
              </div>
            </div>
          </div>

          <div className="participants-grid">
            {participants.filter(p => p.id !== user.id).map((participant) => {
              return (
                <div key={participant.id} className="participant-video">
                  <div className="video-container">
                    <video
                      key={participant.id}
                      ref={(el) => {
                        if (el) {
                          remoteVideoRefs.current.set(participant.id, el);
                          // Set stream if available
                          const stream = remoteStreams.get(participant.id);
                          if (stream && el.srcObject !== stream) {
                            el.srcObject = stream;
                            el.muted = false;
                            el.volume = 1.0;
                            el.play().catch(e => console.log('Auto-play prevented:', e));
                          }
                        }
                      }}
                      autoPlay
                      playsInline
                      muted={false}
                      className="video-element"
                    />
                    {!participant.isVideoOn && (
                      <div className="video-off-indicator">
                        <VideoOff size={24} />
                      </div>
                    )}
                    <div className="video-overlay">
                      <span className="participant-name">{participant.name}</span>
                      <div className="participant-indicators">
                        <span 
                          className="role-badge"
                          style={{ backgroundColor: getRoleColor(participant.role) }}
                        >
                          {getRoleLabel(participant.role)}
                        </span>
                        {participant.isHandRaised && (
                          <Hand size={14} className="hand-raised" />
                        )}
                        <div className="audio-indicator">
                          {participant.isAudioOn ? (
                            <Mic size={14} color="white" />
                          ) : (
                            <MicOff size={14} color="#dc2626" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`whiteboard-section ${isWhiteboardExpanded ? 'expanded' : ''}`}>
          <Whiteboard user={user} isTeacher={isTeacher || isSuperAdmin} classroomId={classroomId} />
        </div>
      </div>

      <div className="classroom-footer">
        <div className="media-controls">
          <button 
            className={`media-button ${isVideoOn ? 'active' : 'inactive'}`}
            onClick={toggleVideo}
            title={isVideoOn ? 'Tắt camera' : 'Bật camera'}
          >
            {isVideoOn ? <Video size={20} /> : <VideoOff size={20} />}
          </button>
          <button 
            className={`media-button ${isAudioOn ? 'active' : 'inactive'}`}
            onClick={toggleAudio}
            title={isAudioOn ? 'Tắt mic' : 'Bật mic'}
          >
            {isAudioOn ? <Mic size={20} /> : <MicOff size={20} />}
          </button>
          <button 
            className={`media-button ${isHandRaised ? 'raised' : ''}`}
            onClick={toggleHandRaise}
            title={isHandRaised ? 'Hạ tay' : 'Giơ tay'}
          >
            <Hand size={20} />
          </button>
        </div>
      </div>

      {/* Participants Panel */}
      {showParticipants && (
        <div className="participants-panel">
          <div className="panel-header">
            <h3>Người tham gia ({participants.length})</h3>
            <button onClick={() => setShowParticipants(false)}>×</button>
          </div>
          <div className="participants-list">
            {participants.map((participant) => (
              <div key={participant.id} className="participant-item">
                <div className="participant-info">
                  <span className="participant-name">{participant.name}</span>
                  <span 
                    className="role-badge"
                    style={{ backgroundColor: getRoleColor(participant.role) }}
                  >
                    {getRoleLabel(participant.role)}
                  </span>
                </div>
                <div className="participant-status">
                  {participant.isHandRaised && (
                    <Hand size={16} className="hand-raised" />
                  )}
                  {participant.isVideoOn ? (
                    <Video size={16} color="#059669" />
                  ) : (
                    <VideoOff size={16} color="#6b7280" />
                  )}
                  {participant.isAudioOn ? (
                    <Mic size={16} color="#059669" />
                  ) : (
                    <MicOff size={16} color="#dc2626" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Panel */}
      {showChat && (
        <div className="chat-panel">
          <div className="panel-header">
            <h3>Chat</h3>
            <button onClick={() => setShowChat(false)}>×</button>
          </div>
          <div className="chat-messages">
            {chatMessages.map((msg) => (
              <div key={msg.id} className="chat-message">
                <div className="message-header">
                  <span 
                    className="sender-name"
                    style={{ color: getRoleColor(msg.role) }}
                  >
                    {msg.sender}
                  </span>
                  <span className="message-time">{msg.time}</span>
                </div>
                <div className="message-content">{msg.message}</div>
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Nhập tin nhắn..."
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            />
            <button onClick={sendMessage}>Gửi</button>
          </div>
        </div>
      )}

      {/* Media Permission Modal for Mobile */}
      {needsMediaPermission && (
        <div className="settings-overlay">
          <div className="settings-modal">
            <div className="settings-header">
              <h2>Cho phép truy cập Camera & Microphone</h2>
            </div>
            <div className="settings-content">
              <p>Để tham gia cuộc gọi video, vui lòng cho phép truy cập camera và microphone.</p>
              <p><strong>Hướng dẫn cho điện thoại:</strong></p>
              <ol style={{ textAlign: 'left', marginLeft: '20px' }}>
                <li>Nhấn nút "Bắt đầu cuộc gọi" bên dưới</li>
                <li>Khi trình duyệt hỏi, chọn "Cho phép" để cấp quyền</li>
                <li>Nếu không hiện popup, vào Settings → Site Settings → Camera/Microphone</li>
              </ol>
              <button 
                className="apply-button" 
                onClick={handleStartCall}
                style={{ 
                  marginTop: '20px', 
                  width: '100%', 
                  fontSize: '18px',
                  padding: '15px',
                  backgroundColor: '#4CAF50',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                🎥 Bắt đầu cuộc gọi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <Settings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onDeviceChange={handleDeviceChange}
        onBackgroundChange={handleBackgroundChange}
      />
    </div>
  );
};

export default Classroom;
