const jwt = require('jsonwebtoken');

const generateToken = (user) => {
  const payload = {
    id: user.id,
    username: user.username,
    email: user.email,
  };

  return jwt.sign(payload, process.env.JWT_SECRET || 'codesync_secret_key', {
    expiresIn: '7d',
  });
};

module.exports = generateToken;
