const BaseIntegration = require('./baseIntegration');
const axios = require('axios');
const env = require('../config/env');

class SlackIntegration extends BaseIntegration {
  constructor() {
    super('slack');
  }

  async getAuthUrl(state) {
    if (!env.SLACK_CLIENT_ID) {
      return `${env.CLIENT_URL}/integrations?provider=slack&simulated=true&state=${encodeURIComponent(state)}`;
    }
    const scopes = encodeURIComponent('chat:write,channels:read,incoming-webhook');
    return `https://slack.com/oauth/v2/authorize?client_id=${env.SLACK_CLIENT_ID}&scope=${scopes}&redirect_uri=${encodeURIComponent(env.SLACK_REDIRECT_URI)}&state=${encodeURIComponent(state)}`;
  }

  async handleCallback(code, state) {
    if (code === 'simulated' || !env.SLACK_CLIENT_ID) {
      return {
        accessToken: 'sim_xoxb_slack_' + Math.random().toString(36).substring(2, 10),
        refreshToken: '',
        accountEmail: 'operator@agentflow.io',
        accountName: 'Agentflow Slack Workspace',
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 30),
        scopes: ['chat:write', 'channels:read', 'incoming-webhook']
      };
    }

    const response = await axios.post('https://slack.com/api/oauth.v2.access', null, {
      params: {
        code,
        client_id: env.SLACK_CLIENT_ID,
        client_secret: env.SLACK_CLIENT_SECRET,
        redirect_uri: env.SLACK_REDIRECT_URI
      }
    });

    if (!response.data.ok) {
      throw new Error(`Slack OAuth error: ${response.data.error}`);
    }

    return {
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token || '',
      accountEmail: response.data.team?.name || 'Slack Team',
      accountName: response.data.team?.name || 'Slack Workspace',
      expiresAt: response.data.expires_in ? new Date(Date.now() + response.data.expires_in * 1000) : null,
      scopes: response.data.scope ? response.data.scope.split(',') : ['chat:write']
    };
  }

  async testConnection(credentials) {
    if (!credentials || !credentials.accessToken) {
      return { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: 'Slack integration is not connected.' };
    }
    if (credentials.accessToken.startsWith('sim_')) {
      return { ok: true, message: 'Simulated Slack connection active.' };
    }
    try {
      const res = await axios.post('https://slack.com/api/auth.test', null, {
        headers: { Authorization: `Bearer ${credentials.accessToken}` }
      });
      if (!res.data.ok) {
        if (res.data.error === 'invalid_auth' || res.data.error === 'token_expired') {
          return { ok: false, error: 'AUTH_EXPIRED', message: 'Slack authorization expired. Please reconnect.' };
        }
        return { ok: false, error: 'API_FAILURE', message: res.data.error };
      }
      return { ok: true, message: `Connected to Slack team: ${res.data.team}` };
    } catch (err) {
      return { ok: false, error: 'API_FAILURE', message: err.message };
    }
  }

  async executeAction(actionName, params = {}, credentials = {}) {
    if (!credentials || !credentials.accessToken) {
      const err = new Error('Slack integration is not connected. Please connect Slack in Integrations.');
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }

    if (credentials.accessToken.startsWith('sim_')) {
      return {
        status: 'posted',
        channel: params.channel || '#general',
        message: params.message || params.text || 'Notification from Agentflow_AI',
        timestamp: new Date().toISOString(),
        ts: '172440' + Date.now().toString().substring(6)
      };
    }

    if (actionName === 'post_message') {
      const res = await axios.post(
        'https://slack.com/api/chat.postMessage',
        {
          channel: params.channel || 'general',
          text: params.message || params.text || 'Agentflow Automation Alert',
          blocks: params.blocks || undefined
        },
        { headers: { Authorization: `Bearer ${credentials.accessToken}` } }
      );
      if (!res.data.ok) {
        throw new Error(`Slack postMessage failed: ${res.data.error}`);
      }
      return { status: 'posted', channel: params.channel, ts: res.data.ts };
    }

    throw new Error(`Unsupported Slack action: ${actionName}`);
  }
}

module.exports = new SlackIntegration();
