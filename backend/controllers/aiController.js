const { reviewCode } = require('../services/aiReviewer');

// @desc    Perform AI code review on requester's code
// @route   POST /api/ai/review
// @access  Private
const getCodeReview = async (req, res) => {
  try {
    const { code, language, fileName } = req.body;

    if (!code || code.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'No code provided for review',
      });
    }

    const result = await reviewCode({ code, language, fileName });

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.error,
      });
    }

    return res.json({
      success: true,
      review: result.review,
    });
  } catch (error) {
    console.error('AI Controller error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error processing AI code review',
    });
  }
};

module.exports = {
  getCodeReview,
};
