const archiver = require('archiver');
const { query } = require('../config/db');
const { executeCode } = require('../services/codeRunner');

// Helper to determine language from filename
const detectLanguage = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return 'javascript';
    case 'py':
      return 'python';
    case 'cpp':
    case 'cc':
    case 'c':
    case 'h':
    case 'hpp':
      return 'cpp';
    case 'java':
      return 'java';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'md':
      return 'markdown';
    default:
      return 'javascript';
  }
};

// @desc    Get all files for a room
// @route   GET /api/files/room/:roomId
// @access  Private
const getFilesByRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    // Verify membership
    const memberCheck = await query(
      'SELECT id FROM room_members WHERE room_id = $1 AND user_id = $2',
      [roomId, userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this room',
      });
    }

    const filesResult = await query(
      'SELECT id, room_id, name, language, code, created_at, updated_at FROM files WHERE room_id = $1 ORDER BY created_at ASC',
      [roomId]
    );

    return res.json({
      success: true,
      files: filesResult.rows,
    });
  } catch (error) {
    console.error('Get files error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching files',
    });
  }
};

// @desc    Get a single file by ID
// @route   GET /api/files/:id
// @access  Private
const getFileById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const fileResult = await query(
      `SELECT f.* FROM files f
       JOIN room_members rm ON f.room_id = rm.room_id
       WHERE f.id = $1 AND rm.user_id = $2`,
      [id, userId]
    );

    if (fileResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'File not found or access denied',
      });
    }

    return res.json({
      success: true,
      file: fileResult.rows[0],
    });
  } catch (error) {
    console.error('Get file error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching file',
    });
  }
};

// @desc    Create a new file in a room
// @route   POST /api/files
// @access  Private
const createFile = async (req, res) => {
  try {
    const { roomId, name, language, code = '' } = req.body;
    const userId = req.user.id;

    if (!roomId || !name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Room ID and file name are required',
      });
    }

    // Check membership
    const memberCheck = await query(
      'SELECT id FROM room_members WHERE room_id = $1 AND user_id = $2',
      [roomId, userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this room',
      });
    }

    const cleanName = name.trim();
    const finalLanguage = language || detectLanguage(cleanName);

    // Prevent duplicate filenames within the same room
    const dupCheck = await query(
      'SELECT id FROM files WHERE room_id = $1 AND LOWER(name) = LOWER($2)',
      [roomId, cleanName]
    );

    if (dupCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'A file with this name already exists in this room',
      });
    }

    const fileResult = await query(
      'INSERT INTO files (room_id, name, language, code) VALUES ($1, $2, $3, $4) RETURNING *',
      [roomId, cleanName, finalLanguage, code]
    );

    return res.status(201).json({
      success: true,
      file: fileResult.rows[0],
    });
  } catch (error) {
    console.error('Create file error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error creating file',
    });
  }
};

// @desc    Update a file (name, code, language)
// @route   PUT /api/files/:id
// @access  Private
const updateFile = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, language } = req.body;
    const userId = req.user.id;

    // Verify file exists and user has room membership
    const fileCheck = await query(
      `SELECT f.* FROM files f
       JOIN room_members rm ON f.room_id = rm.room_id
       WHERE f.id = $1 AND rm.user_id = $2`,
      [id, userId]
    );

    if (fileCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'File not found or access denied',
      });
    }

    const existingFile = fileCheck.rows[0];
    const newName = name !== undefined ? name.trim() : existingFile.name;
    const newCode = code !== undefined ? code : existingFile.code;
    const newLang = language !== undefined ? language : (name ? detectLanguage(newName) : existingFile.language);

    const updateResult = await query(
      `UPDATE files 
       SET name = $1, code = $2, language = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [newName, newCode, newLang, id]
    );

    return res.json({
      success: true,
      file: updateResult.rows[0],
    });
  } catch (error) {
    console.error('Update file error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating file',
    });
  }
};

// @desc    Delete a file
// @route   DELETE /api/files/:id
// @access  Private
const deleteFile = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Verify membership
    const fileCheck = await query(
      `SELECT f.id, f.room_id FROM files f
       JOIN room_members rm ON f.room_id = rm.room_id
       WHERE f.id = $1 AND rm.user_id = $2`,
      [id, userId]
    );

    if (fileCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'File not found or access denied',
      });
    }

    const deletedRoomId = fileCheck.rows[0].room_id;

    await query('DELETE FROM files WHERE id = $1', [id]);

    return res.json({
      success: true,
      message: 'File deleted successfully',
      deletedId: id,
      roomId: deletedRoomId,
    });
  } catch (error) {
    console.error('Delete file error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting file',
    });
  }
};

// @desc    Execute file code or arbitrary room code
// @route   POST /api/files/:id/run or POST /api/files/run
// @access  Private
const runCode = async (req, res) => {
  try {
    const { id } = req.params;
    const { code: providedCode, language: providedLang, input = '' } = req.body;
    const userId = req.user.id;

    let targetCode = providedCode;
    let targetLang = providedLang;

    if (id && id !== 'custom') {
      const fileResult = await query(
        `SELECT f.* FROM files f
         JOIN room_members rm ON f.room_id = rm.room_id
         WHERE f.id = $1 AND rm.user_id = $2`,
        [id, userId]
      );

      if (fileResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'File not found or access denied',
        });
      }

      const file = fileResult.rows[0];
      if (targetCode === undefined) targetCode = file.code;
      if (targetLang === undefined) targetLang = file.language;
    }

    if (targetCode === undefined || targetLang === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Code and language are required to execute',
      });
    }

    const result = await executeCode({
      language: targetLang,
      code: targetCode,
      input,
    });

    return res.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error('Run code error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error executing code',
      error: error.message,
    });
  }
};

// @desc    Download all files in a room as a zip archive
// @route   GET /api/files/room/:roomId/download
// @access  Private
const downloadRoomZip = async (req, res) => {
  try {
    const { roomId } = req.params;
    const userId = req.user.id;

    // Verify membership
    const memberCheck = await query(
      'SELECT id FROM room_members WHERE room_id = $1 AND user_id = $2',
      [roomId, userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this room',
      });
    }

    const roomResult = await query('SELECT name, room_code FROM rooms WHERE id = $1', [roomId]);
    const room = roomResult.rows[0] || { name: 'codesync_project', room_code: 'room' };

    const filesResult = await query('SELECT name, code FROM files WHERE room_id = $1', [roomId]);
    const files = filesResult.rows;

    const safeRoomName = (room.name || 'project').replace(/[^a-zA-Z0-9_-]/g, '_');
    const zipFilename = `${safeRoomName}_${room.room_code || 'export'}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);

    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);

    files.forEach((file) => {
      archive.append(file.code || '', { name: file.name });
    });

    await archive.finalize();
  } catch (error) {
    console.error('Download zip error:', error);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: 'Server error creating project zip',
      });
    }
  }
};

module.exports = {
  detectLanguage,
  getFilesByRoom,
  getFileById,
  createFile,
  updateFile,
  deleteFile,
  runCode,
  downloadRoomZip,
};
