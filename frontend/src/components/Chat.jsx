import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare } from 'lucide-react';

const formatTime = (isoString) => {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};

const Chat = ({ messages, onSendMessage, currentUsername, currentUserId }) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="chat-section">
      <div className="section-label" style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-subtle)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MessageSquare size={13} />
          <span>Room Chat</span>
        </span>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: '12px', marginTop: '24px' }}>
            No messages yet. Send a message to start collaborating!
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf =
              (msg.userId && currentUserId && String(msg.userId) === String(currentUserId)) ||
              (msg.username && currentUsername && msg.username === currentUsername);

            return (
              <div
                key={msg.id || `${msg.timestamp}-${Math.random()}`}
                className={`chat-msg-row ${isSelf ? 'self' : 'other'}`}
              >
                <div className="chat-msg-header">
                  <span className="sender-name">
                    {isSelf ? 'You' : msg.username || 'Anonymous'}
                  </span>
                  <span style={{ fontSize: '10px' }}>{formatTime(msg.timestamp)}</span>
                </div>
                <div className="chat-bubble">{msg.message}</div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-input-field"
          placeholder="Type a message (Enter to send)..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          className="btn btn-primary"
          style={{ padding: '8px 12px' }}
          disabled={!inputText.trim()}
          title="Send message"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
};

export default Chat;
