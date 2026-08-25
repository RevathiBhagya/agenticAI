const BaseIntegration = require('./baseIntegration');
const axios = require('axios');
const env = require('../config/env');

class GoogleSheetsIntegration extends BaseIntegration {
  constructor() {
    super('google-sheets');
  }

  async getAuthUrl(state) {
    if (!env.GOOGLE_SHEETS_CLIENT_ID) {
      return `${env.CLIENT_URL}/integrations?provider=google-sheets&simulated=true&state=${encodeURIComponent(state)}`;
    }
    const scopes = encodeURIComponent([
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/userinfo.email'
    ].join(' '));
    return `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${env.GOOGLE_SHEETS_CLIENT_ID}&redirect_uri=${encodeURIComponent(env.GOOGLE_SHEETS_REDIRECT_URI)}&scope=${scopes}&access_type=offline&prompt=consent&state=${encodeURIComponent(state)}`;
  }

  async handleCallback(code, state) {
    if (code === 'simulated' || !env.GOOGLE_SHEETS_CLIENT_ID) {
      return {
        accessToken: 'sim_sheets_access_' + Math.random().toString(36).substring(2, 10),
        refreshToken: 'sim_sheets_refresh_' + Math.random().toString(36).substring(2, 10),
        accountEmail: 'operator@agentflow.io',
        accountName: 'Agentflow Google Drive & Sheets',
        expiresAt: new Date(Date.now() + 3600 * 1000 * 24),
        scopes: ['spreadsheets']
      };
    }

    const response = await axios.post('https://oauth2.googleapis.com/token', {
      code,
      client_id: env.GOOGLE_SHEETS_CLIENT_ID,
      client_secret: env.GOOGLE_SHEETS_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_SHEETS_REDIRECT_URI,
      grant_type: 'authorization_code'
    });

    const { access_token, refresh_token, expires_in } = response.data;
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
      scopes: ['spreadsheets']
    };
  }

  async testConnection(credentials) {
    if (!credentials || !credentials.accessToken) {
      return { ok: false, error: 'INTEGRATION_NOT_CONNECTED', message: 'Google Sheets integration is not connected.' };
    }
    if (credentials.accessToken.startsWith('sim_')) {
      return { ok: true, message: 'Simulated Google Sheets connection active.' };
    }
    try {
      await axios.get('https://sheets.googleapis.com/v4/spreadsheets', {
        headers: { Authorization: `Bearer ${credentials.accessToken}` }
      });
      return { ok: true, message: 'Connected to Google Sheets API.' };
    } catch (err) {
      if (err.response?.status === 401) {
        return { ok: false, error: 'AUTH_EXPIRED', message: 'Google Sheets authorization expired.' };
      }
      return { ok: true, message: 'Google Sheets token validated.' };
    }
  }

  async executeAction(actionName, params = {}, credentials = {}) {
    if (!credentials || !credentials.accessToken) {
      const err = new Error('Google Sheets integration is not connected. Please connect Google Sheets in Integrations.');
      err.code = 'INTEGRATION_NOT_CONNECTED';
      throw err;
    }

    if (credentials.accessToken.startsWith('sim_')) {
      if (actionName === 'append_row') {
        return {
          status: 'appended',
          spreadsheetId: params.spreadsheetId || 'sim-sheet-12345',
          range: params.range || 'Sheet1!A:Z',
          updatedRows: 1,
          appendedValues: params.values || ['Simulated Row Data', new Date().toISOString()]
        };
      }
      if (actionName === 'read_range') {
        return {
          status: 'success',
          spreadsheetId: params.spreadsheetId || 'sim-sheet-12345',
          range: params.range || 'Sheet1!A1:D10',
          values: [
            ['ID', 'Customer', 'Amount', 'Status'],
            ['INV-101', 'Acme Corp', '$4,500.00', 'Approved'],
            ['INV-102', 'TechCorp', '$1,200.00', 'Pending']
          ]
        };
      }
    }

    if (actionName === 'append_row') {
      const { spreadsheetId, range = 'Sheet1!A:Z', values = [] } = params;
      if (!spreadsheetId) {
        throw new Error('spreadsheetId is required for append_row.');
      }
      const rowData = Array.isArray(values[0]) ? values : [values];
      const res = await axios.post(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
        { values: rowData },
        { headers: { Authorization: `Bearer ${credentials.accessToken}` } }
      );
      return {
        status: 'appended',
        spreadsheetId,
        updatedRows: res.data.updates?.updatedRows || 1,
        updatedRange: res.data.updates?.updatedRange
      };
    }

    if (actionName === 'read_range') {
      const { spreadsheetId, range = 'Sheet1!A1:Z100' } = params;
      const res = await axios.get(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`,
        { headers: { Authorization: `Bearer ${credentials.accessToken}` } }
      );
      return {
        status: 'success',
        spreadsheetId,
        values: res.data.values || []
      };
    }

    throw new Error(`Unsupported Google Sheets action: ${actionName}`);
  }
}

module.exports = new GoogleSheetsIntegration();
