import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon, User, Lock, AlertCircle, CheckCircle, LogOut, X, Eye, EyeOff } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Modal from '../components/Modal';
import '../styles/settings.css';

const Settings = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Modals
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);

  // Edit Profile Form
  const [editUsername, setEditUsername] = useState('');
  const [editProfileError, setEditProfileError] = useState('');
  const [editProfileLoading, setEditProfileLoading] = useState(false);

  // Change Password Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState('');
  const [changePasswordSuccess, setChangePasswordSuccess] = useState('');
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);

  // Global notifications
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Reset forms when modals close
  const handleEditProfileOpen = () => {
    setEditUsername(user?.username || '');
    setEditProfileError('');
    setIsEditProfileOpen(true);
  };

  const handleEditProfileClose = () => {
    setIsEditProfileOpen(false);
    setEditProfileError('');
  };

  const handleChangePasswordOpen = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setChangePasswordError('');
    setChangePasswordSuccess('');
    setIsChangePasswordOpen(true);
  };

  const handleChangePasswordClose = () => {
    setIsChangePasswordOpen(false);
  };

  // Handle Edit Profile Submit
  const handleEditProfileSubmit = async (e) => {
    e.preventDefault();
    setEditProfileError('');

    const trimmedUsername = editUsername.trim();
    if (!trimmedUsername) {
      setEditProfileError('Username is required');
      return;
    }

    if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
      setEditProfileError('Username must be between 3 and 30 characters');
      return;
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(trimmedUsername)) {
      setEditProfileError('Username can only contain letters, numbers, underscores, and hyphens');
      return;
    }

    if (trimmedUsername === user?.username) {
      handleEditProfileClose();
      return;
    }

    setEditProfileLoading(true);
    try {
      const response = await api.put('/auth/profile', { username: trimmedUsername });
      if (response.data.success) {
        updateUser(response.data.user);
        showNotification('Profile updated successfully');
        handleEditProfileClose();
      } else {
        setEditProfileError(response.data.message || 'Failed to update profile');
      }
    } catch (err) {
      setEditProfileError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setEditProfileLoading(false);
    }
  };

  // Handle Change Password Submit
  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setChangePasswordError('');
    setChangePasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setChangePasswordError('All fields are required');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setChangePasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setChangePasswordError('New password must be at least 8 characters long');
      return;
    }

    setChangePasswordLoading(true);
    try {
      const response = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      if (response.data.success) {
        setChangePasswordSuccess('Password updated successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        // Close modal after a brief delay to show success
        setTimeout(() => handleChangePasswordClose(), 1500);
      } else {
        setChangePasswordError(response.data.message || 'Failed to change password');
      }
    } catch (err) {
      setChangePasswordError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangePasswordLoading(false);
    }
  };

  // Handle Sign Out
  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="settings-container">
      <Navbar />

      <main className="settings-content">
        <section className="settings-header">
          <div className="header-icon">
            <SettingsIcon size={28} />
          </div>
          <div className="header-text">
            <h1>Settings</h1>
            <p>Manage your account, profile and security.</p>
          </div>
        </section>

        {notification && (
          <div className={`alert-box ${notification.type === 'success' ? 'alert-success' : 'alert-danger'}`} role="alert">
            {notification.type === 'success' ? (
              <CheckCircle size={16} />
            ) : (
              <AlertCircle size={16} />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Profile Section */}
        <section className="settings-section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Profile</h2>
              <p className="section-description">Your personal information</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleEditProfileOpen}>
              Edit Profile
            </button>
          </div>

          <div className="settings-card">
            <div className="profile-display">
              <div className="profile-avatar-large">
                {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="profile-info">
                <div className="profile-field">
                  <label>Username</label>
                  <span>{user?.username}</span>
                </div>
                <div className="profile-field">
                  <label>Email</label>
                  <div className="email-with-badge">
                    <span>{user?.email}</span>
                    <span className="badge badge-green">Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section className="settings-section">
          <div className="section-header">
            <h2 className="section-title">Security</h2>
          </div>

          <div className="settings-card">
            <div className="security-item">
              <div className="security-info">
                <div className="security-icon">
                  <Lock size={18} />
                </div>
                <div>
                  <h3>Password</h3>
                  <p>Change your account password</p>
                </div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleChangePasswordOpen}>
                Change Password
              </button>
            </div>
          </div>
        </section>

        {/* Account Section */}
        <section className="settings-section">
          <div className="section-header">
            <h2 className="section-title">Account</h2>
          </div>

          <div className="settings-card">
            <div className="security-item danger">
              <div className="security-info">
                <div className="security-icon">
                  <LogOut size={18} />
                </div>
                <div>
                  <h3>Sign Out</h3>
                  <p>Sign out of your CodeSync account</p>
                </div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={handleSignOut}>
                Sign Out
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isEditProfileOpen}
        onClose={handleEditProfileClose}
        title="Edit Profile"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleEditProfileClose}
              disabled={editProfileLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleEditProfileSubmit}
              disabled={editProfileLoading}
            >
              {editProfileLoading ? (
                <>
                  <span className="spinner" style={{ width: 14, height: 14 }}></span>
                  <span>Saving...</span>
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleEditProfileSubmit}>
          {editProfileError && (
            <div className="alert-box alert-danger">
              <AlertCircle size={16} />
              <span>{editProfileError}</span>
            </div>
          )}
          <div className="input-group">
            <label className="input-label">Username</label>
            <input
              type="text"
              className="input-field"
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              autoFocus
              required
              maxLength={30}
            />
          </div>
          <div className="input-group">
            <label className="input-label">Email</label>
            <input
              type="email"
              className="input-field"
              value={user?.email}
              readOnly
            />
            <p style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>
              Email cannot be changed. Contact support if you need to update your email.
            </p>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isChangePasswordOpen}
        onClose={handleChangePasswordClose}
        title="Change Password"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleChangePasswordClose}
              disabled={changePasswordLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleChangePasswordSubmit}
              disabled={changePasswordLoading}
            >
              {changePasswordLoading ? (
                <>
                  <span className="spinner" style={{ width: 14, height: 14 }}></span>
                  <span>Updating...</span>
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleChangePasswordSubmit}>
          {changePasswordError && (
            <div className="alert-box alert-danger">
              <AlertCircle size={16} />
              <span>{changePasswordError}</span>
            </div>
          )}
          {changePasswordSuccess && (
            <div className="alert-box alert-success">
              <CheckCircle size={16} />
              <span>{changePasswordSuccess}</span>
            </div>
          )}

          <div className="input-group">
            <label className="input-label">Current Password</label>
            <div className="password-input-wrapper">
              <input
                type={showCurrentPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">New Password</label>
            <div className="password-input-wrapper">
              <input
                type={showNewPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                autoComplete="new-password"
                minLength={8}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowNewPassword(!showNewPassword)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '4px' }}>
              Must be at least 8 characters
            </p>
          </div>

          <div className="input-group">
            <label className="input-label">Confirm New Password</label>
            <div className="password-input-wrapper">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Settings;