const http = require('http');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const app = require('./app');
const { initDB } = require('./config/db');
const { initSocketIO } = require('./services/socketService');

dotenv.config();

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Attach Socket.IO
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Initialize Socket.IO handlers
initSocketIO(io);

// Start server after DB initialization
const startServer = async () => {
  try {
    await initDB();
    server.listen(PORT, () => {
      console.log(`🚀 CodeSync Backend Server running on port ${PORT}`);
      console.log(`📡 Socket.IO attached and listening`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
