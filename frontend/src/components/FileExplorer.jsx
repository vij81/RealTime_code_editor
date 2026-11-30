import React, { useState } from 'react';
import { Plus, Trash2, FileCode, FileText, Code } from 'lucide-react';
import Modal from './Modal';

const getFileIcon = (fileName, language) => {
  const ext = (fileName || '').split('.').pop().toLowerCase();
  if (['js', 'jsx', 'ts', 'tsx'].includes(ext) || language === 'javascript') {
    return <FileCode size={15} color="#e3b341" />;
  }
  if (['py'].includes(ext) || language === 'python') {
    return <FileCode size={15} color="#58a6ff" />;
  }
  if (['cpp', 'cc', 'c', 'h', 'hpp'].includes(ext) || language === 'cpp') {
    return <Code size={15} color="#bc8cff" />;
  }
  if (['java'].includes(ext) || language === 'java') {
    return <FileCode size={15} color="#ff7b72" />;
  }
  return <FileText size={15} color="#8b949e" />;
};

const FileExplorer = ({
  files,
  activeFile,
  onSelectFile,
  onCreateFile,
  onDeleteFile,
}) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileLang, setNewFileLang] = useState('javascript');
  const [createError, setCreateError] = useState('');
  const [fileToDelete, setFileToDelete] = useState(null);

  const handleOpenCreate = () => {
    setNewFileName('');
    setNewFileLang('javascript');
    setCreateError('');
    setIsCreateModalOpen(true);
  };

  const handleFileNameChange = (e) => {
    const val = e.target.value;
    setNewFileName(val);
    const ext = val.split('.').pop().toLowerCase();
    if (ext === 'js' || ext === 'jsx') setNewFileLang('javascript');
    else if (ext === 'py') setNewFileLang('python');
    else if (ext === 'cpp' || ext === 'c') setNewFileLang('cpp');
    else if (ext === 'java') setNewFileLang('java');
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (!newFileName.trim()) {
      setCreateError('Please enter a valid file name');
      return;
    }
    const exists = files.some(
      (f) => f.name.toLowerCase() === newFileName.trim().toLowerCase()
    );
    if (exists) {
      setCreateError('A file with this name already exists');
      return;
    }

    onCreateFile(newFileName.trim(), newFileLang);
    setIsCreateModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (fileToDelete) {
      onDeleteFile(fileToDelete.id);
      setFileToDelete(null);
    }
  };

  return (
    <aside className="file-explorer">
      <div className="file-explorer-header">
        <span>Files ({files.length})</span>
        <button
          className="btn-icon"
          onClick={handleOpenCreate}
          title="Create New File"
        >
          <Plus size={16} />
        </button>
      </div>

      <ul className="file-list">
        {files.length === 0 ? (
          <li style={{ padding: '16px 12px', fontSize: '12px', color: 'var(--text-dim)', textAlign: 'center' }}>
            No files in room
          </li>
        ) : (
          files.map((file) => {
            const isActive = activeFile && activeFile.id === file.id;
            return (
              <li
                key={file.id}
                className={`file-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectFile(file)}
              >
                <div className="file-info">
                  {getFileIcon(file.name, file.language)}
                  <span>{file.name}</span>
                </div>

                <div className="file-actions" onClick={(e) => e.stopPropagation()}>
                  {files.length > 1 && (
                    <button
                      className="btn-icon"
                      style={{ padding: '2px 4px', color: 'var(--text-dim)' }}
                      title="Delete File"
                      onClick={() => setFileToDelete(file)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </li>
            );
          })
        )}
      </ul>

      {/* Create File Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New File"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCreateSubmit}
            >
              Create File
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit}>
          {createError && <div className="alert-box alert-danger">{createError}</div>}
          <div className="input-group">
            <label className="input-label">File Name (e.g. main.py, app.js)</label>
            <input
              type="text"
              className="input-field"
              value={newFileName}
              onChange={handleFileNameChange}
              placeholder="script.py"
              autoFocus
            />
          </div>

          <div className="input-group">
            <label className="input-label">Language</label>
            <select
              className="input-field"
              value={newFileLang}
              onChange={(e) => setNewFileLang(e.target.value)}
            >
              <option value="javascript">JavaScript (.js)</option>
              <option value="python">Python (.py)</option>
              <option value="cpp">C++ (.cpp)</option>
              <option value="java">Java (.java)</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!fileToDelete}
        onClose={() => setFileToDelete(null)}
        title="Delete File"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setFileToDelete(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={handleConfirmDelete}
            >
              Delete
            </button>
          </>
        }
      >
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
          Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{fileToDelete?.name}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </aside>
  );
};

export default FileExplorer;
