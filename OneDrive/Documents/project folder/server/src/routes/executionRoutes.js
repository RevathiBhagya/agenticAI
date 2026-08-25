const express = require('express');
const executionController = require('../controllers/executionController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', protect, executionController.list);
router.get('/:id', protect, executionController.getById);
router.get('/:id/timeline', protect, executionController.getTimeline);
router.post('/:id/pause', protect, executionController.pause);
router.post('/:id/resume', protect, executionController.resume);
router.post('/:id/cancel', protect, executionController.cancel);

module.exports = router;
