import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Camera, Mic, Palette, X, Volume2 } from 'lucide-react';
import './Settings.css';

interface MediaDevice {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
}

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onDeviceChange: (audioDeviceId: string, videoDeviceId: string) => void;
  onBackgroundChange: (background: string) => void;
}

const Settings: React.FC<SettingsProps> = ({ 
  isOpen, 
  onClose, 
  onDeviceChange, 
  onBackgroundChange 
}) => {
  const [audioDevices, setAudioDevices] = useState<MediaDevice[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDevice[]>([]);
  const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDevice[]>([]);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>('');
  const [selectedVideoDevice, setSelectedVideoDevice] = useState<string>('');
  const [selectedAudioOutput, setSelectedAudioOutput] = useState<string>('');
  const [selectedBackground, setSelectedBackground] = useState<string>('none');

  const backgroundOptions = [
    { id: 'none', name: 'Không có', preview: '#transparent' },
    { id: 'blur', name: 'Làm mờ nền', preview: 'blur(10px)' },
    { id: 'classroom', name: 'Phòng học', preview: '#4f46e5' },
    { id: 'office', name: 'Văn phòng', preview: '#059669' },
    { id: 'home', name: 'Nhà riêng', preview: '#dc2626' },
    { id: 'nature', name: 'Thiên nhiên', preview: '#16a34a' }
  ];

  useEffect(() => {
    if (isOpen) {
      loadMediaDevices();
    }
  }, [isOpen]);

  const loadMediaDevices = async () => {
    try {
      // Request permissions first with mobile-friendly approach
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      // For mobile, request permissions more explicitly
      const constraints = isMobile ? {
        audio: { echoCancellation: true, noiseSuppression: true },
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      } : { audio: true, video: true };
      
      await navigator.mediaDevices.getUserMedia(constraints);
      
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const audioInputs = devices
        .filter(device => device.kind === 'audioinput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Microphone ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));

      const videoInputs = devices
        .filter(device => device.kind === 'videoinput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));

      const audioOutputs = devices
        .filter(device => device.kind === 'audiooutput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `Speaker ${device.deviceId.slice(0, 8)}`,
          kind: device.kind
        }));

      setAudioDevices(audioInputs);
      setVideoDevices(videoInputs);
      setAudioOutputDevices(audioOutputs);

      // Set default selections
      if (audioInputs.length > 0 && !selectedAudioDevice) {
        setSelectedAudioDevice(audioInputs[0].deviceId);
      }
      if (videoInputs.length > 0 && !selectedVideoDevice) {
        setSelectedVideoDevice(videoInputs[0].deviceId);
      }
      if (audioOutputs.length > 0 && !selectedAudioOutput) {
        setSelectedAudioOutput(audioOutputs[0].deviceId);
      }
    } catch (error) {
      console.error('Error loading media devices:', error);
    }
  };

  const handleAudioDeviceChange = (deviceId: string) => {
    setSelectedAudioDevice(deviceId);
    onDeviceChange(deviceId, selectedVideoDevice);
  };

  const handleVideoDeviceChange = (deviceId: string) => {
    setSelectedVideoDevice(deviceId);
    onDeviceChange(selectedAudioDevice, deviceId);
  };

  const handleAudioOutputChange = (deviceId: string) => {
    setSelectedAudioOutput(deviceId);
    // Set audio output device for all audio elements
    const audioElements = document.querySelectorAll('audio, video');
    audioElements.forEach((element: any) => {
      if (element.setSinkId) {
        element.setSinkId(deviceId).catch((error: any) => {
          console.error('Error setting audio output device:', error);
        });
      }
    });
  };

  const handleBackgroundChange = (backgroundId: string) => {
    setSelectedBackground(backgroundId);
    onBackgroundChange(backgroundId);
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay">
      <div className="settings-modal">
        <div className="settings-header">
          <div className="settings-title">
            <SettingsIcon size={24} />
            <h2>Cài đặt</h2>
          </div>
          <button className="close-button" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="settings-content">
          {/* Audio Settings */}
          <div className="settings-section">
            <div className="section-header">
              <Mic size={20} />
              <h3>Microphone</h3>
            </div>
            <div className="device-list">
              {audioDevices.map((device) => (
                <label key={device.deviceId} className="device-option">
                  <input
                    type="radio"
                    name="audioDevice"
                    value={device.deviceId}
                    checked={selectedAudioDevice === device.deviceId}
                    onChange={() => handleAudioDeviceChange(device.deviceId)}
                  />
                  <span className="device-label">{device.label}</span>
                </label>
              ))}
              {audioDevices.length === 0 && (
                <p className="no-devices">Không tìm thấy microphone</p>
              )}
            </div>
          </div>

          {/* Video Settings */}
          <div className="settings-section">
            <div className="section-header">
              <Camera size={20} />
              <h3>Camera</h3>
            </div>
            <div className="device-list">
              {videoDevices.map((device) => (
                <label key={device.deviceId} className="device-option">
                  <input
                    type="radio"
                    name="videoDevice"
                    value={device.deviceId}
                    checked={selectedVideoDevice === device.deviceId}
                    onChange={() => handleVideoDeviceChange(device.deviceId)}
                  />
                  <span className="device-label">{device.label}</span>
                </label>
              ))}
              {videoDevices.length === 0 && (
                <p className="no-devices">Không tìm thấy camera</p>
              )}
            </div>
          </div>

          {/* Speaker Settings */}
          <div className="settings-section">
            <div className="section-header">
              <Volume2 size={20} />
              <h3>Loa</h3>
            </div>
            <div className="device-list">
              {audioOutputDevices.map((device) => (
                <label key={device.deviceId} className="device-option">
                  <input
                    type="radio"
                    name="audioOutputDevice"
                    value={device.deviceId}
                    checked={selectedAudioOutput === device.deviceId}
                    onChange={() => handleAudioOutputChange(device.deviceId)}
                  />
                  <span className="device-label">{device.label}</span>
                </label>
              ))}
              {audioOutputDevices.length === 0 && (
                <p className="no-devices">Không tìm thấy loa</p>
              )}
            </div>
          </div>

          {/* Background Settings */}
          <div className="settings-section">
            <div className="section-header">
              <Palette size={20} />
              <h3>Nền ảo</h3>
            </div>
            <div className="background-grid">
              {backgroundOptions.map((bg) => (
                <button
                  key={bg.id}
                  className={`background-option ${selectedBackground === bg.id ? 'selected' : ''}`}
                  onClick={() => handleBackgroundChange(bg.id)}
                >
                  <div 
                    className="background-preview"
                    style={{ 
                      background: bg.id === 'blur' ? 'url(data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHZpZXdCb3g9IjAgMCAyMCAyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMTAiIGN5PSIxMCIgcj0iMTAiIGZpbGw9IiNGM0Y0RjYiLz4KPC9zdmc+)' : bg.preview,
                      filter: bg.id === 'blur' ? 'blur(2px)' : 'none'
                    }}
                  />
                  <span className="background-name">{bg.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <button className="apply-button" onClick={onClose}>
            Áp dụng
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
