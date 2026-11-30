import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  LogIn,
  Search,
  FolderCode,
  Users,
  Files,
  Copy,
  Check,
  ArrowRight,
  Code2,
  Sparkles,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Modal from '../components/Modal';
import confetti from 'canvas-confetti';
import '../styles/dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(null);

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch rooms from PostgreSQL
  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await api.get('/rooms/my-rooms');
      if (response.data.success) {
        setRooms(response.data.rooms || []);
      }
    } catch (error) {
      console.error('Failed to fetch rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Time greeting helper
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Copy Room Code to clipboard
  const handleCopyCode = (code, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Handle Create Room
  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!newRoomName.trim()) {
      setFormError('Please provide a room name');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const response = await api.post('/rooms', { name: newRoomName.trim() });
      if (response.data.success) {
        setIsCreateOpen(false);
        setNewRoomName('');
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
        // Refresh room list
        await fetchRooms();
        // Automatically navigate to newly created room
        navigate(`/room/${response.data.room.id}`);
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create room');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Join Room
  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinRoomCode.trim()) {
      setFormError('Please enter a room code');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const response = await api.post('/rooms/join', {
        roomCode: joinRoomCode.trim(),
      });
      if (response.data.success) {
        setIsJoinOpen(false);
        setJoinRoomCode('');
        await fetchRooms();
        navigate(`/room/${response.data.room.id}`);
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Invalid or non-existent room code');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered rooms
  const filteredRooms = rooms.filter((r) => {
    const q = searchQuery.toLowerCase();
    return (
      (r.name && r.name.toLowerCase().includes(q)) ||
      (r.room_code && r.room_code.toLowerCase().includes(q))
    );
  });

  // Real aggregate statistics
  const totalFiles = rooms.reduce((acc, r) => acc + (parseInt(r.file_count, 10) || 0), 0);
  const totalMembers = rooms.reduce((acc, r) => acc + (parseInt(r.member_count, 10) || 0), 0);

  return (
    <div className="dashboard-container">
      <Navbar />

      <main className="dashboard-content">
        {/* Hero Section */}
        <section className="dashboard-hero">
          <div className="hero-greeting">
            <h1>
              {getGreeting()}, {user?.username || 'Developer'}
            </h1>
            <p>Collaborate in real-time, write code, execute programs, and get instant AI feedback.</p>
          </div>

          <div className="hero-actions">
            <button
              className="btn btn-secondary"
              onClick={() => {
                setFormError('');
                setJoinRoomCode('');
                setIsJoinOpen(true);
              }}
            >
              <LogIn size={15} />
              <span>Join Room</span>
            </button>

            <button
              className="btn btn-primary"
              onClick={() => {
                setFormError('');
                setNewRoomName('');
                setIsCreateOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Create Room</span>
            </button>
          </div>
        </section>

        {/* Real Statistics Cards */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">
              <FolderCode size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-value">{rooms.length}</span>
              <span className="stat-label">Active Rooms</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <Files size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-value">{totalFiles}</span>
              <span className="stat-label">Total Files</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <Users size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-value">{totalMembers}</span>
              <span className="stat-label">Room Collaborations</span>
            </div>
          </div>
        </section>

        {/* Search & Filter Controls */}
        <div className="controls-bar">
          <div className="search-input-wrapper">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search rooms by name or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Rooms Grid or Empty State */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px', color: 'var(--text-muted)' }}>
            <span className="spinner" style={{ marginRight: '10px' }}></span> Loading your rooms...
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon-wrapper">
              <Code2 size={28} />
            </div>
            <h3 className="empty-title">
              {searchQuery ? 'No matching rooms found' : 'No rooms yet'}
            </h3>
            <p className="empty-desc">
              {searchQuery
                ? 'Try searching with a different room name or room code.'
                : 'Create your first collaborative coding room or join an existing session with a room code.'}
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setIsJoinOpen(true)}
              >
                Join with Code
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setIsCreateOpen(true)}
              >
                Create a Room
              </button>
            </div>
          </div>
        ) : (
          <div className="rooms-grid">
            {filteredRooms.map((room) => {
              const isOwner = user && room.owner_id === user.id;
              const isCopied = copiedCode === room.room_code;

              return (
                <div
                  key={room.id}
                  className="room-card"
                  onClick={() => navigate(`/room/${room.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <div>
                    <div className="room-card-header">
                      <div className="room-name-wrapper">
                        <FolderCode size={18} color="#58a6ff" />
                        <h4 className="room-title">{room.name}</h4>
                      </div>

                      <button
                        className="room-code-badge"
                        onClick={(e) => handleCopyCode(room.room_code, e)}
                        title="Copy Room Code to clipboard"
                      >
                        {isCopied ? <Check size={12} color="#3fb950" /> : <Copy size={12} />}
                        <span>{room.room_code}</span>
                      </button>
                    </div>

                    <div className="room-card-meta">
                      <div className="meta-item">
                        <Users size={13} />
                        <span>{room.member_count || 1} {room.member_count === 1 ? 'member' : 'members'}</span>
                      </div>
                      <div className="meta-item">
                        <Files size={13} />
                        <span>{room.file_count || 0} {room.file_count === 1 ? 'file' : 'files'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="room-card-footer">
                    <span className="owner-tag">
                      {isOwner ? 'Created by you' : `Owner: ${room.owner_username || 'Member'}`}
                    </span>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/room/${room.id}`);
                      }}
                    >
                      <span>Enter</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Room Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Collaborative Room"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsCreateOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCreateRoom}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner"></span>
                  <span>Creating...</span>
                </>
              ) : (
                'Create Room'
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateRoom}>
          {formError && <div className="alert-box alert-danger">{formError}</div>}
          <div className="input-group">
            <label className="input-label">Room Name</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Algorithms & Data Structures"
              value={newRoomName}
              onChange={(e) => setNewRoomName(e.target.value)}
              autoFocus
              required
            />
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            A unique room code will be generated automatically. You can share it with teammates to collaborate in real time.
          </p>
        </form>
      </Modal>

      {/* Join Room Modal */}
      <Modal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        title="Join Room with Code"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsJoinOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleJoinRoom}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner"></span>
                  <span>Joining...</span>
                </>
              ) : (
                'Join Room'
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleJoinRoom}>
          {formError && <div className="alert-box alert-danger">{formError}</div>}
          <div className="input-group">
            <label className="input-label">Room Code (e.g. CS-9X47K)</label>
            <input
              type="text"
              className="input-field"
              placeholder="CS-XXXXXX"
              value={joinRoomCode}
              onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
              autoFocus
              required
              style={{ textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Dashboard;
