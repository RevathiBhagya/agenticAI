class ValidationAgent {
  constructor() {
    this.name = 'validation';
  }

  validateStepOutput(step, output) {
    if (output === undefined || output === null) {
      return {
        isValid: false,
        error: `Node ${step.nodeId} (${step.label}) returned null/undefined output.`,
        missingFields: ['output']
      };
    }

    // Check specific provider expectations
    if (step.provider === 'gmail' && step.action === 'send_email') {
      if (!output.status || output.status !== 'sent') {
        return {
          isValid: false,
          error: 'Email dispatch confirmation was not received.',
          missingFields: ['status']
        };
      }
    }

    if (step.provider === 'slack' && step.action === 'post_message') {
      if (!output.status || output.status !== 'posted') {
        return {
          isValid: false,
          error: 'Slack message post status missing from response.',
          missingFields: ['status']
        };
      }
    }

    if (step.provider === 'google-sheets' && step.action === 'append_row') {
      if (!output.status || output.status !== 'appended') {
        return {
          isValid: false,
          error: 'Google Sheets append confirmation missing.',
          missingFields: ['status']
        };
      }
    }

    return {
      isValid: true,
      validatedAt: new Date().toISOString(),
      fieldsChecked: Object.keys(output).length
    };
  }
}

module.exports = new ValidationAgent();
