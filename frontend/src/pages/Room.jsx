import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Code2,
  ArrowLeft,
  Copy,
  Check,
  Download,
  Sparkles,
  Users,
  MessageSquare,
  Radio,
  FileCode,
} from 'lucide-react';
import api from '../api/axios';
import socket from '../api/socket';
import { useAuth } from '../context/AuthContext';
import FileExplorer from '../components/FileExplorer';
import CodeEditor from '../components/CodeEditor';
import TerminalPanel from '../components/TerminalPanel';
import ConnectedUsers from '../components/ConnectedUsers';
import Chat from '../components/Chat';
import AIReviewModal from '../components/AIReviewModal';
import '../styles/room.css';

const Room = () => {
  const { id: roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  // Room & File State
  const [room, setRoom] = useState(null);
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [codeContent, setCodeContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [isCopied, setIsCopied] = useState(false);

  // Real-time Socket State
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  // Execution State
  const [isRunning, setIsRunning] = useState(false);
  const [stdin, setStdin] = useState('');
  const [output, setOutput] = useState(null);
  const [executionStats, setExecutionStats] = useState(null);

  // AI Review State (Synchronized across Room)
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiReviewText, setAiReviewText] = useState('');
  const [isAILoading, setIsAILoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiRequester, setAiRequester] = useState('');

  const saveTimeoutRef = useRef(null);

  // 1. Fetch Room and Files Initial Data
  const fetchRoomData = async () => {
    try {
      setLoading(true);
      const [roomRes, filesRes] = await Promise.all([
        api.get(`/rooms/${roomId}`),
        api.get(`/files/room/${roomId}`),
      ]);

      if (roomRes.data.success) {
        setRoom(roomRes.data.room);
      }

      if (filesRes.data.success) {
        const loadedFiles = filesRes.data.files || [];
        setFiles(loadedFiles);
        if (loadedFiles.length > 0) {
          setActiveFile(loadedFiles[0]);
          setCodeContent(loadedFiles[0].code || '');
        }
      }
    } catch (error) {
      console.error('Failed to load room:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (roomId) {
      fetchRoomData();
    }
  }, [roomId]);

  // 2. Socket.IO Lifecycle & Event Subscriptions
  useEffect(() => {
    if (!roomId || !user) return;

    if (!socket.connected) {
      socket.connect();
    }

    const handleConnect = () => {
      setIsSocketConnected(true);
      socket.emit('join-room', {
        roomId: String(roomId),
        userId: user.id,
        username: user.username,
      });
    };

    const handleDisconnect = () => {
      setIsSocketConnected(false);
    };

    const handleRoomUsers = (users) => {
      setConnectedUsers(users || []);
    };

    const handleCodeChange = ({ fileId, code, senderSocketId }) => {
      if (senderSocketId !== socket.id) {
        // Update files array state
        setFiles((prevFiles) =>
          prevFiles.map((f) => (f.id === fileId ? { ...f, code } : f))
        );
        // If the current file is the active one, update editor content
        setActiveFile((curActive) => {
          if (curActive && curActive.id === fileId) {
            setCodeContent(code);
          }
          return curActive;
        });
      }
    };

    const handleFileCreated = ({ file }) => {
      setFiles((prev) => {
        if (prev.some((f) => f.id === file.id)) return prev;
        return [...prev, file];
      });
    };

    const handleFileDeleted = ({ fileId }) => {
      setFiles((prev) => {
        const updated = prev.filter((f) => f.id !== fileId);
        setActiveFile((cur) => {
          if (cur && cur.id === fileId) {
            const nextFile = updated.length > 0 ? updated[0] : null;
            if (nextFile) {
              setCodeContent(nextFile.code || '');
            }
            return nextFile;
          }
          return cur;
        });
        return updated;
      });
    };

    const handleChatMessage = (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    };

    const handleCodeRunBroadcast = ({ username, result, fileName }) => {
      // Optional notification or console log
      console.log(`[CodeSync] ${username} ran ${fileName}`);
    };

    const handleAIReviewStart = ({ fileName: fn, requester }) => {
      setIsAIOpen(true);
      setIsAILoading(true);
      setAiError('');
      setAiReviewText('');
      setAiRequester(requester || 'Collaborator');
    };

    const handleAIReviewComplete = ({ fileName: fn, review, error, requester }) => {
      setIsAIOpen(true);
      setIsAILoading(false);
      setAiReviewText(review || '');
      setAiError(error || '');
      setAiRequester(requester || 'Collaborator');
    };

    if (socket.connected) {
      handleConnect();
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('room-users', handleRoomUsers);
    socket.on('code-change', handleCodeChange);
    socket.on('file-created', handleFileCreated);
    socket.on('file-deleted', handleFileDeleted);
    socket.on('chat-message', handleChatMessage);
    socket.on('code-run', handleCodeRunBroadcast);
    socket.on('ai-review-start', handleAIReviewStart);
    socket.on('ai-review-complete', handleAIReviewComplete);

    return () => {
      socket.emit('leave-room');
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('room-users', handleRoomUsers);
      socket.off('code-change', handleCodeChange);
      socket.off('file-created', handleFileCreated);
      socket.off('file-deleted', handleFileDeleted);
      socket.off('chat-message', handleChatMessage);
      socket.off('code-run', handleCodeRunBroadcast);
      socket.off('ai-review-start', handleAIReviewStart);
      socket.off('ai-review-complete', handleAIReviewComplete);
    };
  }, [roomId, user]);

  // 3. File Selection
  const handleSelectFile = (file) => {
    setActiveFile(file);
    setCodeContent(file.code || '');
  };

  // 4. Code Change & Debounced Auto-Save
  const handleEditorCodeChange = (newCode) => {
    setCodeContent(newCode);

    if (!activeFile) return;

    // Update in memory files list
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFile.id ? { ...f, code: newCode } : f))
    );

    // Emit live change to peers via Socket.IO
    socket.emit('code-change', {
      roomId: String(roomId),
      fileId: activeFile.id,
      code: newCode,
    });

    // Debounced save to PostgreSQL backend
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await api.put(`/files/${activeFile.id}`, {
          code: newCode,
        });
      } catch (err) {
        console.error('Auto-save error:', err);
      }
    }, 800);
  };

  // Manual save handler
  const handleManualSave = async () => {
    if (!activeFile) return;
    try {
      await api.put(`/files/${activeFile.id}`, {
        code: codeContent,
      });
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  // 5. File Creation
  const handleCreateFile = async (name, language) => {
    try {
      const response = await api.post('/files', {
        roomId: parseInt(roomId, 10),
        name,
        language,
        code: '',
      });

      if (response.data.success) {
        const newFile = response.data.file;
        setFiles((prev) => [...prev, newFile]);
        setActiveFile(newFile);
        setCodeContent('');

        // Notify room members
        socket.emit('file-created', {
          roomId: String(roomId),
          file: newFile,
        });
      }
    } catch (err) {
      console.error('Create file error:', err);
    }
  };

  // 6. File Deletion
  const handleDeleteFile = async (fileId) => {
    try {
      const response = await api.delete(`/files/${fileId}`);
      if (response.data.success) {
        const remaining = files.filter((f) => f.id !== fileId);
        setFiles(remaining);
        if (activeFile && activeFile.id === fileId) {
          const next = remaining.length > 0 ? remaining[0] : null;
          setActiveFile(next);
          setCodeContent(next ? next.code || '' : '');
        }

        // Notify room members
        socket.emit('file-deleted', {
          roomId: String(roomId),
          fileId,
        });
      }
    } catch (err) {
      console.error('Delete file error:', err);
    }
  };

  // 7. Run Code Action
  const handleRunCode = async () => {
    if (!activeFile) return;

    setIsRunning(true);
    setOutput(null);
    setExecutionStats(null);

    try {
      const response = await api.post(`/files/${activeFile.id}/run`, {
        code: codeContent,
        language: activeFile.language,
        input: stdin,
      });

      if (response.data.success) {
        const res = response.data.result;
        setOutput({
          stdout: res.stdout,
          stderr: res.stderr,
          status: res.success ? 'success' : 'error',
        });
        setExecutionStats({
          time: res.executionTime,
        });

        // Broadcast run event to room
        socket.emit('code-run', {
          roomId: String(roomId),
          result: res,
          fileName: activeFile.name,
          language: activeFile.language,
        });
      }
    } catch (err) {
      setOutput({
        stdout: '',
        stderr: err.response?.data?.message || err.message || 'Execution error occurred',
        status: 'error',
      });
    } finally {
      setIsRunning(false);
    }
  };

  // 8. Download Project ZIP
  const handleDownloadZip = async () => {
    try {
      const response = await api.get(`/files/room/${roomId}/download`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${room?.name || 'codesync_project'}.zip`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  // 9. Send Chat Message
  const handleSendMessage = (text) => {
    if (!text.trim()) return;

    const messagePayload = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      roomId: String(roomId),
      userId: user.id,
      username: user.username,
      message: text.trim(),
      timestamp: new Date().toISOString(),
    };

    // Append locally immediately to prevent duplicate message display
    setChatMessages((prev) => [...prev, messagePayload]);

    // Send via socket to others
    socket.emit('chat-message', messagePayload);
  };

  // 10. AI Code Review (Synchronized across the Room)
  const handleTriggerAIReview = async () => {
    if (!activeFile || !codeContent.trim()) {
      setAiError('Active file is empty. Please add code before requesting a review.');
      setIsAIOpen(true);
      return;
    }

    const currentRequester = user?.username || 'Collaborator';
    setIsAIOpen(true);
    setIsAILoading(true);
    setAiError('');
    setAiReviewText('');
    setAiRequester(currentRequester);

    // Broadcast to room that AI review started
    socket.emit('ai-review-start', {
      roomId: String(roomId),
      fileName: activeFile.name,
      requester: currentRequester,
    });

    try {
      const response = await api.post('/ai/review', {
        code: codeContent,
        language: activeFile.language,
        fileName: activeFile.name,
      });

      if (response.data.success) {
        setAiReviewText(response.data.review);
        // Broadcast the generated review to all room members
        socket.emit('ai-review-complete', {
          roomId: String(roomId),
          fileName: activeFile.name,
          review: response.data.review,
          requester: currentRequester,
        });
      } else {
        const errorMsg = response.data.message || 'Failed to generate review';
        setAiError(errorMsg);
        socket.emit('ai-review-complete', {
          roomId: String(roomId),
          fileName: activeFile.name,
          error: errorMsg,
          requester: currentRequester,
        });
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message || 'Error communicating with AI Review service. Check GEMINI_API_KEY.';
      setAiError(errorMsg);
      socket.emit('ai-review-complete', {
        roomId: String(roomId),
        fileName: activeFile.name,
        error: errorMsg,
        requester: currentRequester,
      });
    } finally {
      setIsAILoading(false);
    }
  };

  // Copy room code helper
  const handleCopyCode = () => {
    if (room?.room_code) {
      navigator.clipboard.writeText(room.room_code);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="room-layout" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        <span className="spinner" style={{ marginRight: '10px' }}></span> Loading collaborative room...
      </div>
    );
  }

  return (
    <div className="room-layout">
      {/* Top IDE Header */}
      <header className="room-header">
        <div className="room-header-left">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/dashboard')}
            title="Return to Dashboard"
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </button>

          <div className="room-name-badge">
            <Code2 size={18} color="#58a6ff" />
            <span>{room?.name || 'CodeSync Room'}</span>
          </div>

          <button
            className="room-code-badge"
            onClick={handleCopyCode}
            title="Click to copy Room Code"
          >
            {isCopied ? <Check size={12} color="#3fb950" /> : <Copy size={12} />}
            <span>{room?.room_code}</span>
          </button>
        </div>

        <div className="room-header-center">
          <div className="badge badge-green" style={{ fontSize: '11px' }}>
            <span className="live-dot" style={{ width: '6px', height: '6px' }}></span>
            <span>{isSocketConnected ? 'Live Collaboration' : 'Reconnecting...'}</span>
          </div>
        </div>

        <div className="room-header-right">
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleDownloadZip}
            title="Download all files in this room as a .zip"
          >
            <Download size={14} />
            <span>Download ZIP</span>
          </button>

          <button
            className="btn btn-purple btn-sm"
            onClick={handleTriggerAIReview}
            title="AI Code Review (Synchronized with Room)"
          >
            <Sparkles size={14} />
            <span>AI Review</span>
          </button>
        </div>
      </header>

      {/* Main IDE Workspace */}
      <div className="room-workspace">
        {/* Left Column: File Explorer */}
        <FileExplorer
          files={files}
          activeFile={activeFile}
          onSelectFile={handleSelectFile}
          onCreateFile={handleCreateFile}
          onDeleteFile={handleDeleteFile}
        />

        {/* Center Column: Editor & Terminal */}
        <main className="editor-container-main">
          <div className="editor-tabs-bar">
            <div className="active-file-indicator">
              <FileCode size={15} color="#58a6ff" />
              <span>{activeFile ? activeFile.name : 'No file selected'}</span>
              {activeFile && (
                <span className="badge" style={{ fontSize: '10px' }}>
                  {activeFile.language}
                </span>
              )}
            </div>
          </div>

          <CodeEditor
            file={activeFile}
            code={codeContent}
            onChange={handleEditorCodeChange}
            onSave={handleManualSave}
          />

          <TerminalPanel
            onRunCode={handleRunCode}
            isRunning={isRunning}
            output={output}
            stdin={stdin}
            setStdin={setStdin}
            executionStats={executionStats}
            onOpenAIReview={handleTriggerAIReview}
          />
        </main>

        {/* Right Column: Connected Users & Live Group Chat */}
        <aside className="room-right-sidebar">
          <ConnectedUsers
            users={connectedUsers}
            currentUserId={user?.id}
          />
          <Chat
            messages={chatMessages}
            onSendMessage={handleSendMessage}
            currentUsername={user?.username}
            currentUserId={user?.id}
          />
        </aside>
      </div>

      {/* Floating, Draggable & Resizable Collaborative AI Code Review Window */}
      <AIReviewModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        review={aiReviewText}
        isLoading={isAILoading}
        error={aiError}
        fileName={activeFile?.name}
        requester={aiRequester}
      />
    </div>
  );
};

export default Room;
