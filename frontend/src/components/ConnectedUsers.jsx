import React from 'react';
import { Users } from 'lucide-react';

const ConnectedUsers = ({ users, currentUserId }) => {
  return (
    <div className="connected-users-section">
      <div className="section-label">
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Users size={13} />
          <span>Connected Users</span>
        </span>
        <span className="badge badge-green" style={{ fontSize: '10px' }}>
          {users.length} online
        </span>
      </div>

      <div className="users-list">
        {users.map((u, idx) => {
          const isSelf = String(u.userId) === String(currentUserId);
          const displayName = u.username || 'Anonymous';
          return (
            <div
              key={u.socketId || `${u.userId}-${idx}`}
              className={`user-tag ${isSelf ? 'self' : ''}`}
              title={`${displayName} ${isSelf ? '(You)' : ''}`}
            >
              <span className="live-dot" style={{ width: '6px', height: '6px' }}></span>
              <span>{displayName}</span>
              {isSelf && <span style={{ fontSize: '10px', opacity: 0.8 }}>(You)</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ConnectedUsers;
