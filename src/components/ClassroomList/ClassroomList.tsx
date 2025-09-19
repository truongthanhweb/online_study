import React, { useState } from 'react';
import type { User, Classroom } from '../../types';
import { 
  Search, 
  Filter, 
  Clock, 
  Users, 
  Video, 
  BookOpen,
  Calendar,
  Play,
  Eye,
  UserCheck
} from 'lucide-react';
import './ClassroomList.css';

interface ClassroomListProps {
  user: User;
  onJoinClassroom: (classroomId: string) => void;
  onBackToDashboard: () => void;
}

const ClassroomList: React.FC<ClassroomListProps> = ({ 
  user, 
  onJoinClassroom, 
  onBackToDashboard 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'live' | 'upcoming' | 'ended'>('all');

  // Mock data - trong thực tế sẽ lấy từ API
  const mockClassrooms: Classroom[] = [
    {
      id: '1',
      name: 'Toán học lớp 10A',
      subject: 'Toán học',
      teacherId: 'teacher1',
      teacherName: 'Cô Nguyễn Thị Lan',
      startTime: '2025-01-13T08:00:00',
      endTime: '2025-01-13T09:30:00',
      status: 'live',
      participantCount: 28,
      maxParticipants: 35
    },
    {
      id: '2',
      name: 'Văn học lớp 11B',
      subject: 'Ngữ văn',
      teacherId: 'teacher2',
      teacherName: 'Thầy Trần Văn Nam',
      startTime: '2025-01-13T10:00:00',
      endTime: '2025-01-13T11:30:00',
      status: 'upcoming',
      participantCount: 0,
      maxParticipants: 30
    },
    {
      id: '3',
      name: 'Hóa học cơ bản',
      subject: 'Hóa học',
      teacherId: 'teacher3',
      teacherName: 'Cô Lê Thị Hoa',
      startTime: '2025-01-13T13:30:00',
      endTime: '2025-01-13T15:00:00',
      status: 'upcoming',
      participantCount: 0,
      maxParticipants: 25
    },
    {
      id: '4',
      name: 'Vật lý lớp 12',
      subject: 'Vật lý',
      teacherId: 'teacher4',
      teacherName: 'Thầy Phạm Minh Tuấn',
      startTime: '2025-01-12T14:00:00',
      endTime: '2025-01-12T15:30:00',
      status: 'ended',
      participantCount: 32,
      maxParticipants: 35
    }
  ];

  const filteredClassrooms = mockClassrooms.filter(classroom => {
    const matchesSearch = classroom.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         classroom.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         classroom.teacherName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || classroom.status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return '#dc2626';
      case 'upcoming': return '#059669';
      case 'ended': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'Đang diễn ra';
      case 'upcoming': return 'Sắp diễn ra';
      case 'ended': return 'Đã kết thúc';
      default: return status;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const canJoinClassroom = (classroom: Classroom) => {
    if (user.role === 'super_admin') return true;
    if (user.role === 'teacher' && classroom.teacherId === user.id) return true;
    if (classroom.status === 'live') return true;
    if (classroom.status === 'upcoming') return true;
    return false;
  };

  return (
    <div className="classroom-list">
      <div className="classroom-list-header">
        <div className="header-top">
          <button className="back-button" onClick={onBackToDashboard}>
            ← Về Dashboard
          </button>
          <h1>Danh sách lớp học</h1>
        </div>
        
        <div className="search-filter-section">
          <div className="search-box">
            <Search size={20} className="search-icon" />
            <input
              type="text"
              placeholder="Tìm kiếm lớp học, môn học, giáo viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="filter-section">
            <Filter size={20} />
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value as any)}
            >
              <option value="all">Tất cả</option>
              <option value="live">Đang diễn ra</option>
              <option value="upcoming">Sắp diễn ra</option>
              <option value="ended">Đã kết thúc</option>
            </select>
          </div>
        </div>
      </div>

      <div className="classroom-grid">
        {filteredClassrooms.map((classroom) => (
          <div key={classroom.id} className="classroom-card">
            <div className="classroom-header">
              <div className="classroom-info">
                <h3>{classroom.name}</h3>
                <p className="subject">
                  <BookOpen size={16} />
                  {classroom.subject}
                </p>
              </div>
              <div 
                className="status-badge"
                style={{ backgroundColor: getStatusColor(classroom.status) }}
              >
                {getStatusText(classroom.status)}
              </div>
            </div>

            <div className="classroom-details">
              <div className="detail-item">
                <UserCheck size={16} />
                <span>{classroom.teacherName}</span>
              </div>
              
              <div className="detail-item">
                <Calendar size={16} />
                <span>{formatDate(classroom.startTime)}</span>
              </div>
              
              <div className="detail-item">
                <Clock size={16} />
                <span>
                  {formatTime(classroom.startTime)} - {formatTime(classroom.endTime)}
                </span>
              </div>
              
              <div className="detail-item">
                <Users size={16} />
                <span>
                  {classroom.participantCount}/{classroom.maxParticipants} học viên
                </span>
              </div>
            </div>

            <div className="classroom-actions">
              {canJoinClassroom(classroom) ? (
                <button 
                  className={`join-button ${classroom.status}`}
                  onClick={() => onJoinClassroom(classroom.id)}
                  disabled={classroom.status === 'ended'}
                >
                  {classroom.status === 'live' ? (
                    <>
                      <Video size={16} />
                      Tham gia ngay
                    </>
                  ) : classroom.status === 'upcoming' ? (
                    <>
                      <Play size={16} />
                      Vào lớp
                    </>
                  ) : (
                    <>
                      <Eye size={16} />
                      Xem lại
                    </>
                  )}
                </button>
              ) : (
                <button className="join-button disabled" disabled>
                  <Eye size={16} />
                  Không thể tham gia
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredClassrooms.length === 0 && (
        <div className="empty-state">
          <BookOpen size={48} className="empty-icon" />
          <h3>Không tìm thấy lớp học</h3>
          <p>Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc</p>
        </div>
      )}
    </div>
  );
};

export default ClassroomList;
