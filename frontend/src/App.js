import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import ProgressCalendarPage from './pages/ProgressCalendarPage';
import Navbar from './components/Navbar';
import { Link } from 'react-router-dom';
import './index.css';

const hasSession = () => {
  try {
    const u = JSON.parse(localStorage.getItem('user'));
    return Boolean(u?.token || localStorage.getItem('token'));
  } catch {
    return Boolean(localStorage.getItem('token'));
  }
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(hasSession);
  useEffect(() => {
    const syncAuth = () => setIsAuthenticated(hasSession());
    window.addEventListener('storage', syncAuth);
    return () => window.removeEventListener('storage', syncAuth);
  }, []);
  const handleLogin = () => setIsAuthenticated(true);
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };
  return (
    <Router>
      <Navbar isAuthenticated={isAuthenticated} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<DashboardPage isAuthenticated={isAuthenticated} />} />
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
        <Route path="/register" element={<RegisterPage onLogin={handleLogin} />} />
        <Route path="/profile" element={isAuthenticated ? <ProfilePage /> : <Navigate to="/login" replace />} />
        <Route path="/progress-calendar" element={isAuthenticated ? <ProgressCalendarPage /> : <Navigate to="/login" replace />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>HabitFlow — MERN Habit &amp; Streak Tracker</span>
          <div className="site-footer-links">
            <Link to="/">Dashboard</Link>
            <Link to="/progress-calendar">Progress</Link>
            <Link to="/profile">Profile</Link>
          </div>
        </div>
      </footer>
    </Router>
  );
}
export default App;
