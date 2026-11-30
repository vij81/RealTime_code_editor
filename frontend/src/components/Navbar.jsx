import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2, LogOut, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="dashboard-header">
      <div className="brand-section">
        <Link to="/dashboard" className="brand-logo">
          <div className="brand-icon-wrapper">
            <Code2 size={18} strokeWidth={2.5} />
          </div>
          <span>CodeSync</span>
        </Link>
      </div>

      <div className="header-user-section">
        <Link to="/settings" className="btn btn-icon settings-btn" title="Settings">
          <Settings size={18} />
        </Link>

        <div className="user-pill">
          <div className="user-avatar">
            {user?.username ? user.username.charAt(0) : 'U'}
          </div>
          <span>{user?.username || 'User'}</span>
        </div>

        <button
          onClick={handleLogout}
          className="btn btn-secondary btn-sm"
          title="Sign out of CodeSync"
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
