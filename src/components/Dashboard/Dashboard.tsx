import React from 'react';
import { type User, type UserRole } from '../../types';
import { 
  Users, 
  Calendar, 
  BookOpen, 
  Settings, 
  Bell, 
  BarChart3,
  UserPlus,
  Clock,
  Video,
  MessageSquare
} from 'lucide-react';
import './Dashboard.css';

interface DashboardProps {
  user: User;
  onNavigateToClassrooms: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigateToClassrooms }) => {
  const getDashboardContent = () => {
    switch (user.role) {
      case 'super_admin':
        return {
          title: 'Bảng điều khiển Super Admin',
          stats: [
            { label: 'Tổng số lớp học', value: '156', icon: BookOpen, color: '#059669' },
            { label: 'Giáo viên hoạt động', value: '24', icon: Users, color: '#2563eb' },
            { label: 'Học sinh đang học', value: '1,247', icon: Users, color: '#7c3aed' },
            { label: 'Lớp đang diễn ra', value: '8', icon: Video, color: '#dc2626' }
          ],
          quickActions: [
            { label: 'Quản lý người dùng', icon: UserPlus, action: () => {} },
            { label: 'Thống kê hệ thống', icon: BarChart3, action: () => {} },
            { label: 'Cài đặt hệ thống', icon: Settings, action: () => {} },
            { label: 'Xem tất cả lớp học', icon: BookOpen, action: onNavigateToClassrooms }
          ]
        };
      
      case 'teacher':
        return {
          title: 'Bảng điều khiển Giáo viên',
          stats: [
            { label: 'Lớp học của tôi', value: '12', icon: BookOpen, color: '#059669' },
            { label: 'Học sinh', value: '284', icon: Users, color: '#2563eb' },
            { label: 'Lớp hôm nay', value: '3', icon: Calendar, color: '#7c3aed' },
            { label: 'Tin nhắn mới', value: '7', icon: MessageSquare, color: '#dc2626' }
          ],
          quickActions: [
            { label: 'Tạo lớp học mới', icon: BookOpen, action: () => {} },
            { label: 'Vào lớp học', icon: Video, action: onNavigateToClassrooms },
            { label: 'Lịch dạy', icon: Calendar, action: () => {} },
            { label: 'Tin nhắn', icon: MessageSquare, action: () => {} }
          ]
        };
      
      case 'student':
        return {
          title: 'Bảng điều khiển Học sinh',
          stats: [
            { label: 'Lớp đã đăng ký', value: '8', icon: BookOpen, color: '#059669' },
            { label: 'Lớp hôm nay', value: '4', icon: Calendar, color: '#2563eb' },
            { label: 'Bài tập chưa nộp', value: '2', icon: Clock, color: '#dc2626' },
            { label: 'Thông báo mới', value: '5', icon: Bell, color: '#7c3aed' }
          ],
          quickActions: [
            { label: 'Vào lớp học', icon: Video, action: onNavigateToClassrooms },
            { label: 'Lịch học', icon: Calendar, action: () => {} },
            { label: 'Bài tập', icon: BookOpen, action: () => {} },
            { label: 'Thông báo', icon: Bell, action: () => {} }
          ]
        };
      
      case 'observer':
        return {
          title: 'Bảng điều khiển Người dự giờ',
          stats: [
            { label: 'Lớp được mời', value: '3', icon: BookOpen, color: '#059669' },
            { label: 'Lớp hôm nay', value: '1', icon: Calendar, color: '#2563eb' },
            { label: 'Lớp đã tham gia', value: '15', icon: Video, color: '#7c3aed' },
            { label: 'Thông báo', value: '2', icon: Bell, color: '#dc2626' }
          ],
          quickActions: [
            { label: 'Vào lớp học', icon: Video, action: onNavigateToClassrooms },
            { label: 'Lịch dự giờ', icon: Calendar, action: () => {} },
            { label: 'Ghi chú', icon: MessageSquare, action: () => {} },
            { label: 'Thông báo', icon: Bell, action: () => {} }
          ]
        };
      
      default:
        return {
          title: 'Bảng điều khiển',
          stats: [],
          quickActions: []
        };
    }
  };

  const { title, stats, quickActions } = getDashboardContent();

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="welcome-section">
          <h1>{title}</h1>
          <p>Chào mừng, <strong>{user.name}</strong>!</p>
        </div>
        <div className="user-info">
          <div className="user-avatar">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} />
            ) : (
              <div className="avatar-placeholder">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="user-details">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role === 'teacher' ? 'Giáo viên' : 
              user.role === 'student' ? 'Học sinh' : 
              user.role === 'observer' ? 'Người dự giờ' : 'Super Admin'}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-stats">
        {stats.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <div key={index} className="stat-card">
              <div className="stat-icon" style={{ backgroundColor: stat.color }}>
                <IconComponent size={24} color="white" />
              </div>
              <div className="stat-content">
                <h3>{stat.value}</h3>
                <p>{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-actions">
        <h2>Thao tác nhanh</h2>
        <div className="actions-grid">
          {quickActions.map((action, index) => {
            const IconComponent = action.icon;
            return (
              <button 
                key={index} 
                className="action-card"
                onClick={action.action}
              >
                <IconComponent size={24} />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="dashboard-recent">
        <h2>Hoạt động gần đây</h2>
        <div className="recent-activities">
          <div className="activity-item">
            <div className="activity-icon">
              <Video size={16} />
            </div>
            <div className="activity-content">
              <p><strong>Lớp Toán 10A</strong> đã kết thúc</p>
              <span>2 giờ trước</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">
              <MessageSquare size={16} />
            </div>
            <div className="activity-content">
              <p>Tin nhắn mới từ <strong>Nguyễn Văn A</strong></p>
              <span>4 giờ trước</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">
              <BookOpen size={16} />
            </div>
            <div className="activity-content">
              <p>Bài tập <strong>Chương 3</strong> đã được giao</p>
              <span>1 ngày trước</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
