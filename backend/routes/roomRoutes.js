const express = require('express');
const router = express.Router();
const {
  createRoom,
  joinRoom,
  getMyRooms,
  getRoomById,
} = require('../controllers/roomController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, createRoom);
router.post('/join', protect, joinRoom);
router.get('/my-rooms', protect, getMyRooms);
router.get('/:id', protect, getRoomById);

module.exports = router;
