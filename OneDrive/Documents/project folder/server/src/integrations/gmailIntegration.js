const BaseIntegration = require('./baseIntegration');
const axios = require('axios');
const env = require('../config/env');

class GmailIntegration extends BaseIntegration {
  constructor() {
    super('gmail');
  }

  async getAuthUrl(state) {
    if (!env.GMAIL_CLIENT_ID) {
      // Return simulated auth URL if keys are not configured yet in .env
      return `${env.CLIENT_URL}/integrations?provider=gmail&simulated=true&state=${encodeURIComponent(state)}`;
    }
    const scopes = encodeURIComponent([
      'https://www.googleapis.com/auth/gmail.send',
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/userinfo.email'
    ].join(' '));
    return `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${env.GMAIL_CLIENT_ID}&redirect_uri=${encodeURIComponent(env.GMAIL_REDIRECT_URI)}&scope=${scopes}&access_type=offline&prompt=consent&state=${encodeURIComponent(state)}`;
  }

  async handleCallback(code, state) {
    if (code === 'simulated' || !env.GMAIL_CLIENT_ID) {
      return {
        accessToken: 'sim_gmail_access_' + Math.random().toString(36).substring(2, 10),
        refreshToken: 'sim_gmail_refresh_' + Math.random().toString(36).substring(2, 10),
        accountEmail: 'operator@agentflow.io',
        accountName: 'Agentflow Gmail Account',
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24),
        scopes: ['gmail.send', 'gmail.readonly']
      };
    }

    const response = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: env.GMAIL_CLIENT_SECRET,
      redirect_uri: env.GMAIL_REDIRECT_URI,
      grant_type: 'authorization_code'
    });

    const { access_token, refresh_token, expires_in } = response.data;
    
    // Fetch user profile email
    let accountEmail = 'unknown@gmail.com';
    try {
      const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      accountEmail = userRes.data.email;
    } catch (e) {}

    return {
      accessToken: access_token,
      refreshToken: refresh_token || '',
      accountEmail,
      accountName: accountEmail,
      expiresAt: new Date(Date.now() + (expires_in || 3600) * 1000),
      scopes: ['gmail.send', 'gmail.readonly']
    };
  }

  async testConnection(credentials) {
    if (!credentials || !credentials.accessToken) {
      return { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: 'Gmail integration is not connected.' };
    }
    if (credentials.accessToken.startsWith('sim_')) {
      return { ok: true, message: 'Simulated connection active.' };
    }
    try {
      await axios.get('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${credentials.accessToken}` }
      });
      return { ok: true, message: 'Connected to Gmail API.' };
    } catch (err) {
      if (err.response?.status === 401) {
        return { ok: false, error: 'AUTH_EXPIRED', message: 'Gmail authorization has expired. Please reconnect.' };
      }
      return { ok: false, error: 'API_FAILURE', message: err.message };
    }
  }

  async executeAction(actionName, params = {}, credentials = {}) {
    if (!credentials || !credentials.accessToken) {
      const err = new Error('Gmail integration is not connected. Please connect your Gmail account in Integrations.');
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }

    if (credentials.accessToken.startsWith('sim_')) {
      if (actionName === 'send_email') {
        return {
          status: 'sent',
          messageId: 'sim-msg-' + Date.now(),
          to: params.to || 'recipient@example.com',
          subject: params.subject || 'Automated Notification',
          bodySnippet: (params.body || '').substring(0, 100),
          sentAt: new Date().toISOString()
        };
      }
      if (actionName === 'read_emails' || actionName === 'search_inbox') {
        return {
          status: 'success',
          count: 1,
          messages: [
            {
              id: 'sim-msg-001',
              from: 'customer@acme.com',
              subject: 'Invoice #8492 for Processing',
              snippet: 'Attached is the invoice for services rendered in August 2026. Total: $4,500.00',
              date: new Date().toISOString()
            }
          ]
        };
      }
    }

    if (actionName === 'send_email') {
      const { to, subject, body } = params;
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject || '').toString('base64')}?=`;
      const messageParts = [
        `To: ${to}`,
        'Content-Type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${utf8Subject}`,
        '',
        body || ''
      ];
      const message = messageParts.join('\n');
      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const res = await axios.post(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
        { raw: encodedMessage },
        { headers: { Authorization: `Bearer ${credentials.accessToken}` } }
      );
      return { status: 'sent', messageId: res.data.id, to, subject };
    }

    throw new Error(`Unsupported Gmail action: ${actionName}`);
  }
}

module.exports = new GmailIntegration();
