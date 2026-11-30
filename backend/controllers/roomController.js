const crypto = require('crypto');
const { query } = require('../config/db');

// Helper to generate unique room code
const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CS-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// @desc    Create a new collaborative room
// @route   POST /api/rooms
// @access  Private
const createRoom = async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user.id;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Room name is required',
      });
    }

    // Generate unique room code
    let roomCode = generateRoomCode();
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 10) {
      const existing = await query(
        'SELECT id FROM rooms WHERE room_code = $1',
        [roomCode]
      );
      if (existing.rows.length === 0) {
        isUnique = true;
      } else {
        roomCode = generateRoomCode();
        attempts++;
      }
    }

    // Insert room
    const roomResult = await query(
      'INSERT INTO rooms (name, room_code, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [name.trim(), roomCode, userId]
    );

    const room = roomResult.rows[0];

    // Add creator to room_members
    await query(
      'INSERT INTO room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [room.id, userId]
    );

    // Create default starter file
    await query(
      'INSERT INTO files (room_id, name, language, code) VALUES ($1, $2, $3, $4)',
      [
        room.id,
        'index.js',
        'javascript',
        '// Welcome to CodeSync - Real-time Collaborative Code Editor\n\nfunction greet(name) {\n  return `Hello, ${name}! Welcome to CodeSync.`;\n}\n\nconsole.log(greet("Developer"));\n',
      ]
    );

    return res.status(201).json({
      success: true,
      room,
    });
  } catch (error) {
    console.error('Create room error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error creating room',
    });
  }
};

// @desc    Join an existing room by room code
// @route   POST /api/rooms/join
// @access  Private
const joinRoom = async (req, res) => {
  try {
    const { roomCode } = req.body;
    const userId = req.user.id;

    if (!roomCode || roomCode.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Room code is required',
      });
    }

    const cleanCode = roomCode.trim().toUpperCase();

    const roomResult = await query(
      'SELECT r.*, u.username as owner_username FROM rooms r LEFT JOIN users u ON r.owner_id = u.id WHERE UPPER(r.room_code) = $1',
      [cleanCode]
    );

    if (roomResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Room with this code was not found',
      });
    }

    const room = roomResult.rows[0];

    // Insert into room_members (prevent duplicates via UNIQUE constraint / ON CONFLICT)
    await query(
      'INSERT INTO room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT (room_id, user_id) DO NOTHING',
      [room.id, userId]
    );

    return res.json({
      success: true,
      room,
      message: 'Successfully joined room',
    });
  } catch (error) {
    console.error('Join room error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error joining room',
    });
  }
};

// @desc    Get all rooms for the logged-in user with real counts
// @route   GET /api/rooms/my-rooms
// @access  Private
const getMyRooms = async (req, res) => {
  try {
    const userId = req.user.id;

    const myRoomsQuery = `
      SELECT 
        r.id, 
        r.name, 
        r.room_code, 
        r.owner_id, 
        r.created_at,
        u.username AS owner_username,
        COUNT(DISTINCT rm_all.user_id)::int AS member_count,
        COUNT(DISTINCT f.id)::int AS file_count
      FROM rooms r
      JOIN room_members rm ON r.id = rm.room_id AND rm.user_id = $1
      LEFT JOIN users u ON r.owner_id = u.id
      LEFT JOIN room_members rm_all ON r.id = rm_all.room_id
      LEFT JOIN files f ON r.id = f.room_id
      GROUP BY r.id, r.name, r.room_code, r.owner_id, r.created_at, u.username
      ORDER BY r.created_at DESC
    `;

    const roomsResult = await query(myRoomsQuery, [userId]);

    return res.json({
      success: true,
      rooms: roomsResult.rows,
    });
  } catch (error) {
    console.error('Get my rooms error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching user rooms',
    });
  }
};

// @desc    Get room details by ID
// @route   GET /api/rooms/:id
// @access  Private
const getRoomById = async (req, res) => {
  try {
    const roomId = req.params.id;
    const userId = req.user.id;

    // Check membership
    const memberCheck = await query(
      'SELECT id FROM room_members WHERE room_id = $1 AND user_id = $2',
      [roomId, userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this room. Please join using the room code first.',
      });
    }

    const roomResult = await query(
      `SELECT r.*, u.username AS owner_username 
       FROM rooms r 
       LEFT JOIN users u ON r.owner_id = u.id 
       WHERE r.id = $1`,
      [roomId]
    );

    if (roomResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Room not found',
      });
    }

    // Get room members
    const membersResult = await query(
      `SELECT u.id, u.username, u.email, rm.joined_at 
       FROM room_members rm 
       JOIN users u ON rm.user_id = u.id 
       WHERE rm.room_id = $1 
       ORDER BY rm.joined_at ASC`,
      [roomId]
    );

    return res.json({
      success: true,
      room: {
        ...roomResult.rows[0],
        members: membersResult.rows,
      },
    });
  } catch (error) {
    console.error('Get room by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error fetching room details',
    });
  }
};

module.exports = {
  createRoom,
  joinRoom,
  getMyRooms,
  getRoomById,
};
