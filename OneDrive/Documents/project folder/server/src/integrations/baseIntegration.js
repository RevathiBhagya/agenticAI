class BaseIntegration {
  constructor(providerName) {
    if (new.target === BaseIntegration) {
      throw new TypeError("Cannot construct BaseIntegration instances directly");
    }
    this.provider = providerName;
  }

  getProviderName() {
    return this.provider;
  }

  async getAuthUrl(state) {
    throw new Error(`getAuthUrl() not implemented for ${this.provider}`);
  }

  async handleCallback(code, state) {
    throw new Error(`handleCallback() not implemented for ${this.provider}`);
  }

  async testConnection(credentials) {
    throw new Error(`testConnection() not implemented for ${this.provider}`);
  }

  async executeAction(actionName, params, credentials) {
    throw new Error(`executeAction() not implemented for ${this.provider}`);
  }
}

module.exports = BaseIntegration;
