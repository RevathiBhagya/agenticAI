const BaseIntegration = require('./baseIntegration');
const axios = require('axios');
const env = require('../config/env');

class DiscordIntegration extends BaseIntegration {
  constructor() {
    super('discord');
  }

  async getAuthUrl(state) {
    if (!env.DISCORD_CLIENT_ID) {
      return `${env.CLIENT_URL}/integrations?provider=discord&simulated=true&state=${encodeURIComponent(state)}`;
    }
    const scopes = encodeURIComponent('bot messages.read webhook.incoming identify');
    return `https://discord.com/oauth2/authorize?client_id=${env.DISCORD_CLIENT_ID}&permissions=2048&scope=${scopes}&redirect_uri=${encodeURIComponent(env.DISCORD_REDIRECT_URI)}&response_type=code&state=${encodeURIComponent(state)}`;
  }

  async handleCallback(code, state) {
    if (code === 'simulated' || !env.DISCORD_CLIENT_ID) {
      return {
        accessToken: 'sim_discord_token_' + Math.random().toString(36).substring(2, 10),
        refreshToken: '',
        accountEmail: 'operator@agentflow.io',
        accountName: 'Agentflow Discord Bot Server',
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24 * 30),
        scopes: ['bot', 'webhook.incoming']
      };
    }

    const params = new URLSearchParams();
    params.append('client_id', env.DISCORD_CLIENT_ID);
    params.append('client_secret', env.DISCORD_CLIENT_SECRET);
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', env.DISCORD_REDIRECT_URI);

    const response = await axios.post('https://discord.com/api/oauth2/token', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const { access_token, refresh_token, expires_in, guild } = response.data;
    return {
      accessToken: access_token,
      refreshToken: refresh_token || '',
      accountEmail: guild?.name || 'Discord Guild',
      accountName: guild?.name || 'Discord Server',
      expiresAt: new Date(Date.now() + (expires_in || 604800) * 1000),
      scopes: ['bot']
    };
  }

  async testConnection(credentials) {
    if (!credentials || (!credentials.accessToken && !credentials.webhookUrl && !env.DISCORD_BOT_TOKEN)) {
      return { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: 'Discord integration is not connected.' };
    }
    if (credentials.accessToken?.startsWith('sim_')) {
      return { ok: true, message: 'Simulated Discord bot connected.' };
    }
    try {
      const res = await axios.get('https://discord.com/api/v10/users/@me', {
        headers: { Authorization: `Bearer ${credentials.accessToken}` }
      });
      return { ok: true, message: `Connected as Discord User: ${res.data.username}` };
    } catch (err) {
      return { ok: false, error: 'API_FAILURE', message: err.message };
    }
  }

  async executeAction(actionName, params = {}, credentials = {}) {
    if (!credentials || (!credentials.accessToken && !params.webhookUrl)) {
      const err = new Error('Discord integration is not connected. Connect Discord in Integrations or provide webhookUrl.');
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }

    if (credentials.accessToken?.startsWith('sim_')) {
      return {
        status: 'delivered',
        channelId: params.channelId || 'general-ops',
        content: params.content || params.message || 'Discord Alert from Agentflow',
        deliveredAt: new Date().toISOString()
      };
    }

    const webhookUrl = params.webhookUrl || credentials.webhookUrl;
    if (webhookUrl) {
      await axios.post(webhookUrl, {
        content: params.content || params.message || 'Automation Alert',
        embeds: params.embeds || [
          {
            title: params.title || 'Agentflow Automation Step',
            description: params.description || params.content || 'Action executed successfully.',
            color: 5814783
          }
        ]
      });
      return { status: 'sent_via_webhook', webhookUrl: webhookUrl.replace(/(discord\.com\/api\/webhooks\/\d+\/).+/, '$1***') };
    }

    if (actionName === 'post_message') {
      const channelId = params.channelId || credentials.channelId;
      if (!channelId) {
        throw new Error('Discord channelId is required.');
      }
      const botToken = env.DISCORD_BOT_TOKEN || credentials.botToken || credentials.accessToken;
      const res = await axios.post(
        `https://discord.com/api/v10/channels/${channelId}/messages`,
        {
          content: params.content || params.message || 'Agentflow Alert'
        },
        {
          headers: { Authorization: `Bot ${botToken}` }
        }
      );
      return { status: 'posted', messageId: res.data.id, channelId };
    }

    throw new Error(`Unsupported Discord action: ${actionName}`);
  }
}

module.exports = new DiscordIntegration();
