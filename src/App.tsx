import { useState, useEffect } from 'react';
import type { User } from './types';
import Login from './components/Login/Login';
import Dashboard from './components/Dashboard/Dashboard';
import ClassroomList from './components/ClassroomList/ClassroomList';
import Classroom from './components/Classroom/Classroom';
import { socketService } from './services/socketService';
import './App.css';

type AppState = 'login' | 'dashboard' | 'classrooms' | 'classroom';

function App() {
  const [currentState, setCurrentState] = useState<AppState>('login');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentClassroomId, setCurrentClassroomId] = useState<string | null>(null);

  // Connect to socket when user logs in
  useEffect(() => {
    if (currentUser) {
      socketService.connect();
      console.log('Socket connected for user:', currentUser.name);
    } else {
      socketService.disconnect();
      console.log('Socket disconnected');
    }

    // Cleanup on unmount
    return () => {
      socketService.disconnect();
    };
  }, [currentUser]);

  const handleLogin = (userData: { name: string; email: string; role: User['role'] }) => {
    const user: User = {
      id: Date.now().toString(),
      name: userData.name,
      email: userData.email,
      role: userData.role
    };
    setCurrentUser(user);
    setCurrentState('dashboard');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentState('login');
    setCurrentClassroomId(null);
  };

  const handleNavigateToClassrooms = () => {
    setCurrentState('classrooms');
  };

  const handleBackToDashboard = () => {
    setCurrentState('dashboard');
  };

  const handleJoinClassroom = (classroomId: string) => {
    setCurrentClassroomId(classroomId);
    setCurrentState('classroom');
  };

  const handleLeaveClassroom = () => {
    setCurrentClassroomId(null);
    setCurrentState('classrooms');
  };

  const renderCurrentView = () => {
    if (!currentUser && currentState !== 'login') {
      return <Login onLogin={handleLogin} />;
    }

    switch (currentState) {
      case 'login':
        return <Login onLogin={handleLogin} />;
      
      case 'dashboard':
        return currentUser ? (
          <Dashboard 
            user={currentUser} 
            onNavigateToClassrooms={handleNavigateToClassrooms}
          />
        ) : <Login onLogin={handleLogin} />;
      
      case 'classrooms':
        return currentUser ? (
          <ClassroomList 
            user={currentUser}
            onJoinClassroom={handleJoinClassroom}
            onBackToDashboard={handleBackToDashboard}
          />
        ) : <Login onLogin={handleLogin} />;
      
      case 'classroom':
        return currentUser && currentClassroomId ? (
          <Classroom 
            user={currentUser}
            classroomId={currentClassroomId}
            onLeaveClassroom={handleLeaveClassroom}
          />
        ) : <Login onLogin={handleLogin} />;
      
      default:
        return <Login onLogin={handleLogin} />;
    }
  };

  return (
    <div className="app">
      {renderCurrentView()}
      
      {/* Logout button - only show when logged in and not in classroom */}
      {currentUser && currentState !== 'login' && currentState !== 'classroom' && (
        <button 
          className="logout-button"
          onClick={handleLogout}
          title="Đăng xuất"
        >
          Đăng xuất
        </button>
      )}
    </div>
  );
}

export default App;
