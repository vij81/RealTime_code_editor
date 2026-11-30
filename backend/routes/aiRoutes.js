const express = require('express');
const router = express.Router();
const { getCodeReview } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

router.post('/review', protect, getCodeReview);

module.exports = router;
