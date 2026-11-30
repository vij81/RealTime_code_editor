const express = require('express');
const router = express.Router();
const {
  getFilesByRoom,
  getFileById,
  createFile,
  updateFile,
  deleteFile,
  runCode,
  downloadRoomZip,
} = require('../controllers/fileController');
const { protect } = require('../middleware/authMiddleware');

router.get('/room/:roomId', protect, getFilesByRoom);
router.get('/room/:roomId/download', protect, downloadRoomZip);
router.get('/:id', protect, getFileById);
router.post('/', protect, createFile);
router.put('/:id', protect, updateFile);
router.delete('/:id', protect, deleteFile);
router.post('/run', protect, runCode);
router.post('/:id/run', protect, runCode);

module.exports = router;
