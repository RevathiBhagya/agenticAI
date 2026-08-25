const crypto = require('crypto');
const env = require('../config/env');
const IntegrationModel = require('../models/Integration');
const gmailIntegration = require('../integrations/gmailIntegration');
const slackIntegration = require('../integrations/slackIntegration');
const discordIntegration = require('../integrations/discordIntegration');
const googleSheetsIntegration = require('../integrations/googleSheetsIntegration');

class IntegrationService {
  constructor() {
    this.providers = {
      gmail: gmailIntegration,
      slack: slackIntegration,
      discord: discordIntegration,
      'google-sheets': googleSheetsIntegration
    };
  }

  _getKey() {
    let key = env.CREDENTIAL_ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    if (key.length === 64) {
      return Buffer.from(key, 'hex');
    }
    return crypto.createHash('sha256').update(String(key)).digest();
  }

  encrypt(text) {
    if (!text) return { encrypted: '', iv: '', tag: '' };
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this._getKey(), iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    return {
      encrypted,
      iv: iv.toString('hex'),
      tag
    };
  }

  decrypt(encryptedHex, ivHex, tagHex) {
    if (!encryptedHex || !ivHex || !tagHex) return '';
    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', this._getKey(), Buffer.from(ivHex, 'hex'));
      decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
      let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (err) {
      console.error('Decryption failed for credential token.');
      return '';
    }
  }

  async getAuthUrl(providerName, userId) {
    const provider = this.providers[providerName];
    if (!provider) {
      const err = new Error(`Unsupported integration provider: ${providerName}`);
      err.statusCode = 400;
      throw err;
    }
    const state = Buffer.from(JSON.stringify({ userId, provider: providerName, ts: Date.now() })).toString('base64');
    const authUrl = await provider.getAuthUrl(state);
    return { provider: providerName, authUrl, state };
  }

  async handleOAuthCallback(providerName, code, state) {
    let stateData = {};
    try {
      if (state) {
        stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf8'));
      }
    } catch (e) {}

    const userId = stateData.userId || 'system_operator';
    const provider = this.providers[providerName];
    if (!provider) {
      throw new Error(`Provider not supported: ${providerName}`);
    }

    const tokenData = await provider.handleCallback(code, state);
    const { encrypted: encAccess, iv, tag } = this.encrypt(tokenData.accessToken);
    const { encrypted: encRefresh, iv: refreshTokenIv, tag: refreshTokenTag } = this.encrypt(tokenData.refreshToken || '');

    const existing = await IntegrationModel.findOne({ owner: userId, provider: providerName });
    if (existing) {
      await IntegrationModel.findByIdAndUpdate(existing._id || existing.id, {
        isConnected: true,
        accountEmail: tokenData.accountEmail || '',
        accountName: tokenData.accountName || '',
        scopes: tokenData.scopes || [],
        encryptedAccessToken: encAccess,
        encryptedRefreshToken: encRefresh,
        tokenIv: iv,
        tokenTag: tag,
        refreshTokenIv,
        refreshTokenTag,
        expiresAt: tokenData.expiresAt || null,
        lastTestedAt: new Date(),
        healthStatus: 'HEALTHY'
      });
    } else {
      await IntegrationModel.create({
        owner: userId,
        provider: providerName,
        isConnected: true,
        accountEmail: tokenData.accountEmail || '',
        accountName: tokenData.accountName || '',
        scopes: tokenData.scopes || [],
        encryptedAccessToken: encAccess,
        encryptedRefreshToken: encRefresh,
        tokenIv: iv,
        tokenTag: tag,
        refreshTokenIv,
        refreshTokenTag,
        expiresAt: tokenData.expiresAt || null,
        lastTestedAt: new Date(),
        healthStatus: 'HEALTHY'
      });
    }

    return { provider: providerName, success: true, accountEmail: tokenData.accountEmail };
  }

  async getUserIntegrations(userId) {
    const list = await IntegrationModel.find({ owner: userId }).exec();
    const providers = ['gmail', 'slack', 'discord', 'google-sheets'];

    return providers.map(p => {
      const found = list.find(item => item.provider === p);
      if (found) {
        return {
          id: found._id || found.id,
          provider: p,
          isConnected: !!found.isConnected,
          accountEmail: found.accountEmail || '',
          accountName: found.accountName || '',
          healthStatus: found.healthStatus || (found.isConnected ? 'HEALTHY' : 'DISCONNECTED'),
          lastTestedAt: found.lastTestedAt,
          scopes: found.scopes || []
        };
      }
      return {
        id: null,
        provider: p,
        isConnected: false,
        accountEmail: '',
        accountName: '',
        healthStatus: 'DISCONNECTED',
        lastTestedAt: null,
        scopes: []
      };
    });
  }

  async getDecryptedCredentials(userId, providerName) {
    const doc = await IntegrationModel.findOne({ owner: userId, provider: providerName });
    if (!doc || !doc.isConnected) {
      return null;
    }
    if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= Date.now()) {
      await IntegrationModel.findByIdAndUpdate(doc._id || doc.id, {
        healthStatus: 'EXPIRED'
      });
      return { expired: true };
    }
    const accessToken = this.decrypt(doc.encryptedAccessToken, doc.tokenIv, doc.tokenTag);
    const refreshToken = this.decrypt(
      doc.encryptedRefreshToken,
      doc.refreshTokenIv || doc.tokenIv,
      doc.refreshTokenTag || doc.tokenTag
    );
    return {
      accessToken,
      refreshToken,
      accountEmail: doc.accountEmail,
      metadata: doc.metadata || {}
    };
  }

  async testConnection(userId, providerName) {
    const provider = this.providers[providerName];
    if (!provider) {
      return { ok: false, error: 'UNKNOWN_PROVIDER', message: `Unknown provider ${providerName}` };
    }

    const credentials = await this.getDecryptedCredentials(userId, providerName);
    if (!credentials) {
      return { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: `${providerName} is not connected.` };
    }
    if (credentials.expired) {
      return { ok: false, error: 'AUTH_EXPIRED', message: `${providerName} credentials have expired.` };
    }

    const result = await provider.testConnection(credentials);
    const doc = await IntegrationModel.findOne({ owner: userId, provider: providerName });
    if (doc) {
      await IntegrationModel.findByIdAndUpdate(doc._id || doc.id, {
        lastTestedAt: new Date(),
        healthStatus: result.ok ? 'HEALTHY' : (result.error === 'AUTH_EXPIRED' ? 'EXPIRED' : 'ERROR')
      });
    }
    return result;
  }

  async manualSetup(userId, { provider: providerName, apiKey, botToken, webhookUrl, accountEmail }) {
    const { encrypted: encAccess, iv, tag } = this.encrypt(apiKey || botToken || webhookUrl || 'manual_key');
    const existing = await IntegrationModel.findOne({ owner: userId, provider: providerName });
    
    const updateData = {
      isConnected: true,
      accountEmail: accountEmail || 'manual-config@agentflow.io',
      accountName: `${providerName} (Manual API Config)`,
      encryptedAccessToken: encAccess,
      tokenIv: iv,
      tokenTag: tag,
      healthStatus: 'HEALTHY',
      lastTestedAt: new Date(),
      metadata: { webhookUrl, botToken }
    };

    if (existing) {
      await IntegrationModel.findByIdAndUpdate(existing._id || existing.id, updateData);
    } else {
      await IntegrationModel.create({
        owner: userId,
        provider: providerName,
        ...updateData
      });
    }

    return { success: true, provider: providerName };
  }

  async executeAction(userId, providerName, actionName, params) {
    const provider = this.providers[providerName];
    if (!provider) {
      const err = new Error(`Provider ${providerName} is not registered in integration layer.`);
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }

    const credentials = await this.getDecryptedCredentials(userId, providerName);
    if (!credentials) {
      const err = new Error(`Integration ${providerName} is not connected. Please connect it in the Integrations panel.`);
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }
    if (credentials.expired) {
      const err = new Error(`Integration ${providerName} credentials have expired. Reconnect it in the Integrations panel.`);
      err.code = 'AUTH_EXPIRED';
      throw err;
    }

    return provider.executeAction(actionName, params, credentials);
  }
}

module.exports = new IntegrationService();
