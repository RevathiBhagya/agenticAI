const express = require('express');
const { body, param, validationResult } = require('express-validator');
const integrationController = require('../controllers/integrationController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request parameters.',
        details: errors.array()
      }
    });
  }
  next();
}

router.get('/', protect, integrationController.listUserIntegrations);
router.get('/status', protect, integrationController.getStatus);
router.get('/oauth/error', integrationController.oauthError);
router.get(
  '/oauth/:provider/start',
  protect,
  [param('provider').isIn(['gmail', 'slack', 'discord', 'google-sheets'])],
  validate,
  integrationController.startOAuth
);
router.get(
  '/oauth/:provider/callback',
  [param('provider').isIn(['gmail', 'slack', 'discord', 'google-sheets'])],
  validate,
  integrationController.handleOAuthCallback
);
router.post(
  '/',
  protect,
  [
    body('provider').isIn(['gmail', 'slack', 'discord', 'google-sheets', 'openrouter', 'gemini']).withMessage('Invalid provider'),
  ],
  validate,
  integrationController.manualSetup
);
router.post(
  '/:provider/test',
  protect,
  [param('provider').isIn(['gmail', 'slack', 'discord', 'google-sheets'])],
  validate,
  integrationController.testConnection
);

module.exports = router;
