const integrationService = require('../services/integrationService');
const env = require('../config/env');

class IntegrationController {
  async listUserIntegrations(req, res, next) {
    try {
      const integrations = await integrationService.getUserIntegrations(req.user.id);
      res.status(200).json({
        success: true,
        data: integrations
      });
    } catch (err) {
      next(err);
    }
  }

  async getStatus(req, res, next) {
    try {
      const integrations = await integrationService.getUserIntegrations(req.user.id);
      const results = {};
      for (const item of integrations) {
        if (item.isConnected) {
          results[item.provider] = await integrationService.testConnection(req.user.id, item.provider);
        } else {
          results[item.provider] = { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: 'Not connected' };
        }
      }
      res.status(200).json({
        success: true,
        data: results
      });
    } catch (err) {
      next(err);
    }
  }

  async startOAuth(req, res, next) {
    try {
      const { provider } = req.params;
      const result = await integrationService.getAuthUrl(provider, req.user.id);
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  async handleOAuthCallback(req, res, next) {
    try {
      const { provider } = req.params;
      const { code, state, error } = req.query;

      if (error) {
        return res.redirect(`${env.CLIENT_URL}/integrations?error=${encodeURIComponent(error)}`);
      }

      await integrationService.handleOAuthCallback(provider, code, state);
      res.redirect(`${env.CLIENT_URL}/integrations?connected=${encodeURIComponent(provider)}`);
    } catch (err) {
      res.redirect(`${env.CLIENT_URL}/integrations?error=${encodeURIComponent(err.message)}`);
    }
  }

  async oauthError(req, res, next) {
    res.status(400).json({
      success: false,
      error: {
        code: 'OAUTH_ERROR',
        message: req.query.error_description || req.query.error || 'OAuth authorization failed'
      }
    });
  }

  async manualSetup(req, res, next) {
    try {
      const { provider, apiKey, botToken, webhookUrl, accountEmail } = req.body;
      const result = await integrationService.manualSetup(req.user.id, {
        provider,
        apiKey,
        botToken,
        webhookUrl,
        accountEmail
      });
      res.status(200).json({
        success: true,
        message: `${provider} credentials saved successfully.`,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  async testConnection(req, res, next) {
    try {
      const { provider } = req.params;
      const result = await integrationService.testConnection(req.user.id, provider);
      res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new IntegrationController();
