import React, { useState } from 'react';
import { User, LogIn, Users, GraduationCap, Shield, Eye } from 'lucide-react';
import type { UserRole } from '../../types';
import './Login.css';

interface LoginProps {
  onLogin: (user: { name: string; email: string; role: UserRole }) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'student' as UserRole
  });

  const roleOptions = [
    { value: 'super_admin', label: 'Super Admin', icon: Shield, color: '#dc2626' },
    { value: 'teacher', label: 'Giáo viên', icon: GraduationCap, color: '#059669' },
    { value: 'student', label: 'Học sinh', icon: Users, color: '#2563eb' },
    { value: 'observer', label: 'Người dự giờ', icon: Eye, color: '#7c3aed' }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.email) {
      onLogin(formData);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRoleSelect = (role: UserRole) => {
    setFormData({
      ...formData,
      role
    });
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="logo">
            <GraduationCap size={48} className="logo-icon" />
            <h1>Online Study</h1>
          </div>
          <p>Hệ thống học trực tuyến</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="name">Họ và tên</label>
            <div className="input-wrapper">
              <User size={20} className="input-icon" />
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Nhập họ và tên"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-wrapper">
              <LogIn size={20} className="input-icon" />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Nhập email"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Vai trò</label>
            <div className="role-selection">
              {roleOptions.map((option) => {
                const IconComponent = option.icon;
                return (
                  <div
                    key={option.value}
                    className={`role-option ${formData.role === option.value ? 'selected' : ''}`}
                    onClick={() => handleRoleSelect(option.value as UserRole)}
                    style={{ '--role-color': option.color } as React.CSSProperties}
                  >
                    <IconComponent size={24} />
                    <span>{option.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <button type="submit" className="login-button">
            <LogIn size={20} />
            Đăng nhập
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
