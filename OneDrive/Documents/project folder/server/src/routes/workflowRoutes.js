const express = require('express');
const { body, param, validationResult } = require('express-validator');
const workflowController = require('../controllers/workflowController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request input data.',
        details: errors.array()
      }
    });
  }
  next();
}

router.get('/dashboard', protect, workflowController.getDashboard);
router.get('/', protect, workflowController.list);
router.post(
  '/',
  protect,
  [
    body('name').trim().notEmpty().withMessage('Workflow name is required'),
    body('nodes').optional().isArray().withMessage('Nodes must be an array'),
    body('edges').optional().isArray().withMessage('Edges must be an array')
  ],
  validate,
  workflowController.create
);
router.post(
  '/generate',
  protect,
  [
    body('prompt').trim().notEmpty().withMessage('Prompt text is required')
  ],
  validate,
  workflowController.generate
);
router.get('/:id', protect, workflowController.getById);
router.put('/:id', protect, workflowController.update);
router.post('/:id/duplicate', protect, workflowController.duplicate);
router.post('/:id/execute', protect, workflowController.execute);
router.delete('/:id', protect, workflowController.delete);

module.exports = router;
