class RecoveryAgent {
  constructor() {
    this.name = 'recovery';
  }

  classifyError(error) {
    const message = (error.message || '').toLowerCase();
    const code = (error.code || '').toUpperCase();

    if (code === 'AUTH_EXPIRED' || message.includes('auth') || message.includes('unauthorized') || message.includes('token expired') || message.includes('invalid_auth')) {
      return {
        category: 'AUTH_EXPIRED',
        retryable: false,
        action: 'escalate',
        reason: 'Third-party integration credentials expired or invalid. Operator intervention required.'
      };
    }

    if (code === 'INTEGRATION_NOT_CONNECTED' || message.includes('not connected') || message.includes('credential')) {
      return {
        category: 'AUTH_EXPIRED',
        retryable: false,
        action: 'escalate',
        reason: 'Integration is not connected. Operator must configure connection in Integrations.'
      };
    }

    if (code === 'RATE_LIMIT' || message.includes('rate limit') || message.includes('429') || message.includes('too many requests')) {
      return {
        category: 'RATE_LIMIT',
        retryable: true,
        action: 'retry_with_backoff',
        backoffDelayMs: 3000,
        reason: 'Upstream rate limit reached. Re-queuing with exponential backoff.'
      };
    }

    if (code === 'MISSING_FIELDS' || message.includes('missing') || message.includes('required')) {
      return {
        category: 'MISSING_FIELDS',
        retryable: false,
        action: 'escalate',
        reason: 'Data validation failed due to missing required schema fields.'
      };
    }

    if (message.includes('timeout') || message.includes('econnreset') || message.includes('socket hang up') || message.includes('503')) {
      return {
        category: 'TRANSIENT',
        retryable: true,
        action: 'retry_with_backoff',
        backoffDelayMs: 1500,
        reason: 'Transient network failure detected. Retrying node execution.'
      };
    }

    return {
      category: 'API_FAILURE',
      retryable: true,
      action: 'retry_with_backoff',
      backoffDelayMs: 2000,
      reason: error.message || 'Upstream service returned an execution error.'
    };
  }

  calculateBackoff(retryCount, baseDelayMs = 1500) {
    return Math.min(baseDelayMs * Math.pow(2, retryCount), 15000);
  }
}

module.exports = new RecoveryAgent();
