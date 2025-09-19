import SimplePeer from 'simple-peer';
import { socketService } from './socketService';
import type { PeerConnection } from '../types';

class WebRTCService {
  private localStream: MediaStream | null = null;
  private peers: Map<string, PeerConnection> = new Map();
  private isInitialized = false;

  async initialize(audioDeviceId?: string, videoDeviceId?: string) {
    if (this.isInitialized) return;

    try {
      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia is not supported in this browser or context. Please use HTTPS or localhost.');
      }

      // Mobile-optimized constraints with fallback
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      const constraints: MediaStreamConstraints = {
        video: videoDeviceId ? {
          deviceId: { exact: videoDeviceId },
          width: { ideal: isMobile ? 640 : 1280 },
          height: { ideal: isMobile ? 480 : 720 },
          frameRate: { ideal: isMobile ? 15 : 30 },
          facingMode: isMobile ? 'user' : undefined
        } : {
          width: { ideal: isMobile ? 640 : 1280 },
          height: { ideal: isMobile ? 480 : 720 },
          frameRate: { ideal: isMobile ? 15 : 30 },
          facingMode: isMobile ? 'user' : undefined
        },
        audio: audioDeviceId ? {
          deviceId: { exact: audioDeviceId },
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: isMobile ? 16000 : 44100
        } : {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: isMobile ? 16000 : 44100
        }
      };

      // Try with full constraints first, fallback to basic if fails
      try {
        this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (error) {
        console.warn('Full constraints failed, trying basic constraints:', error);
        // Fallback to basic constraints for mobile compatibility
        const basicConstraints: MediaStreamConstraints = {
          video: true,
          audio: true
        };
        this.localStream = await navigator.mediaDevices.getUserMedia(basicConstraints);
      }

      this.isInitialized = true;
      console.log('WebRTC đã được khởi tạo thành công');
    } catch (error) {
      console.error('Lỗi khi khởi tạo WebRTC:', error);
      throw error;
    }
  }

  async switchDevices(audioDeviceId?: string, videoDeviceId?: string) {
    if (!this.localStream) return;

    try {
      // Stop current tracks
      this.localStream.getTracks().forEach(track => track.stop());

      // Get new stream with specified devices
      const constraints: MediaStreamConstraints = {
        video: videoDeviceId ? 
          {
            deviceId: { exact: videoDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          } : 
          {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          },
        audio: audioDeviceId ?
          {
            deviceId: { exact: audioDeviceId },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          } :
          {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
      };

      const newStream = await navigator.mediaDevices.getUserMedia(constraints);

      // Replace tracks in all peer connections
      const videoTrack = newStream.getVideoTracks()[0];
      const audioTrack = newStream.getAudioTracks()[0];

      this.peers.forEach(({ peer }) => {
        if (peer && !peer.destroyed) {
          // Replace video track
          if (videoTrack) {
            const oldVideoTrack = this.localStream?.getVideoTracks()[0];
            if (oldVideoTrack) {
              peer.replaceTrack(oldVideoTrack, videoTrack, newStream);
            }
          }
          
          // Replace audio track
          if (audioTrack) {
            const oldAudioTrack = this.localStream?.getAudioTracks()[0];
            if (oldAudioTrack) {
              peer.replaceTrack(oldAudioTrack, audioTrack, newStream);
            }
          }
        }
      });

      this.localStream = newStream;
      console.log('Đã chuyển đổi thiết bị thành công');
    } catch (error) {
      console.error('Lỗi khi chuyển đổi thiết bị:', error);
      throw error;
    }
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  async createPeerConnection(
    peerId: string, 
    isInitiator: boolean = false,
    onStream?: (stream: MediaStream) => void,
    onClose?: () => void
  ): Promise<SimplePeer.Instance> {
    if (!this.localStream) {
      throw new Error('Local stream chưa được khởi tạo');
    }

    const peer = new SimplePeer({
      initiator: isInitiator,
      trickle: false,
      stream: this.localStream,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      }
    });

    // Xử lý signal events
    peer.on('signal', (signal) => {
      socketService.sendSignal(peerId, signal);
    });

    // Xử lý khi nhận được stream từ peer
    peer.on('stream', (remoteStream) => {
      console.log('Nhận được stream từ peer:', peerId);
      if (onStream) {
        onStream(remoteStream);
      }
    });

    // Xử lý khi kết nối được thiết lập
    peer.on('connect', () => {
      console.log('Đã kết nối với peer:', peerId);
    });

    // Xử lý lỗi
    peer.on('error', (error) => {
      console.error('Lỗi peer connection:', error);
    });

    // Xử lý khi peer đóng kết nối
    peer.on('close', () => {
      console.log('Peer đã đóng kết nối:', peerId);
      this.removePeer(peerId);
      if (onClose) {
        onClose();
      }
    });

    // Lưu peer connection
    const peerConnection: PeerConnection = {
      peerId,
      peer,
      stream: undefined
    };

    this.peers.set(peerId, peerConnection);
    return peer;
  }

  handleSignal(fromPeerId: string, signal: any) {
    const peerConnection = this.peers.get(fromPeerId);
    if (peerConnection && peerConnection.peer) {
      peerConnection.peer.signal(signal);
    }
  }

  removePeer(peerId: string) {
    const peerConnection = this.peers.get(peerId);
    if (peerConnection) {
      if (peerConnection.peer && !peerConnection.peer.destroyed) {
        peerConnection.peer.destroy();
      }
      this.peers.delete(peerId);
    }
  }

  toggleVideo(enabled: boolean) {
    if (this.localStream) {
      const videoTracks = this.localStream.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  toggleAudio(enabled: boolean) {
    if (this.localStream) {
      const audioTracks = this.localStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  getAllPeers(): Map<string, PeerConnection> {
    return this.peers;
  }

  async switchCamera() {
    if (!this.localStream) return;

    try {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        const constraints = videoTrack.getConstraints();
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: {
            ...constraints,
            facingMode: constraints.facingMode === 'user' ? 'environment' : 'user'
          },
          audio: true
        });

        // Thay thế track cũ bằng track mới
        const newVideoTrack = newStream.getVideoTracks()[0];
        this.peers.forEach(({ peer }) => {
          if (peer && !peer.destroyed) {
            peer.replaceTrack(videoTrack, newVideoTrack, this.localStream!);
          }
        });

        // Cập nhật local stream
        this.localStream.removeTrack(videoTrack);
        this.localStream.addTrack(newVideoTrack);
        videoTrack.stop();
      }
    } catch (error) {
      console.error('Lỗi khi chuyển camera:', error);
    }
  }

  async shareScreen(): Promise<MediaStream | null> {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });

      // Thay thế video track bằng screen share
      if (this.localStream) {
        const videoTrack = this.localStream.getVideoTracks()[0];
        const screenTrack = screenStream.getVideoTracks()[0];

        this.peers.forEach(({ peer }) => {
          if (peer && !peer.destroyed) {
            peer.replaceTrack(videoTrack, screenTrack, this.localStream!);
          }
        });

        this.localStream.removeTrack(videoTrack);
        this.localStream.addTrack(screenTrack);
        videoTrack.stop();

        // Xử lý khi user dừng share screen
        screenTrack.onended = async () => {
          await this.stopScreenShare();
        };
      }

      return screenStream;
    } catch (error) {
      console.error('Lỗi khi chia sẻ màn hình:', error);
      return null;
    }
  }

  async stopScreenShare() {
    try {
      // Quay lại camera thường
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      if (this.localStream) {
        const currentVideoTrack = this.localStream.getVideoTracks()[0];
        const newVideoTrack = newStream.getVideoTracks()[0];

        this.peers.forEach(({ peer }) => {
          if (peer && !peer.destroyed) {
            peer.replaceTrack(currentVideoTrack, newVideoTrack, this.localStream!);
          }
        });

        this.localStream.removeTrack(currentVideoTrack);
        this.localStream.addTrack(newVideoTrack);
        currentVideoTrack.stop();
      }
    } catch (error) {
      console.error('Lỗi khi dừng chia sẻ màn hình:', error);
    }
  }

  destroy() {
    // Đóng tất cả peer connections
    this.peers.forEach((peerConnection) => {
      if (peerConnection.peer && !peerConnection.peer.destroyed) {
        peerConnection.peer.destroy();
      }
    });
    this.peers.clear();

    // Dừng local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    this.isInitialized = false;
    console.log('WebRTC service đã được dọn dẹp');
  }
}

// Export singleton instance
export const webrtcService = new WebRTCService();
export default webrtcService;
