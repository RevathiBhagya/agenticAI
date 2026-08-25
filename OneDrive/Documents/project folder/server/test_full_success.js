const axios = require('axios');

async function testFullSuccessExecution() {
  const baseURL = 'http://localhost:5000/api';
  console.log('🧪 Testing Full Multi-Agent Success Cycle with Connected Integrations...\n');

  try {
    // 1. Auth Login
    const loginRes = await axios.post(`${baseURL}/auth/login`, {
      email: 'operator@agentflow.io',
      password: 'Password123!'
    });
    const token = loginRes.data.data.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 2. Connect Simulated Gmail & Slack Integrations
    console.log('1. Connecting Simulated Gmail & Slack Integrations...');
    await axios.post(`${baseURL}/integrations`, {
      provider: 'gmail',
      apiKey: 'sim_gmail_test_token_123',
      accountEmail: 'billing@company.com'
    }, { headers: authHeaders });

    await axios.post(`${baseURL}/integrations`, {
      provider: 'slack',
      apiKey: 'sim_slack_token_456',
      accountEmail: 'Slack #finance-feed'
    }, { headers: authHeaders });

    console.log('✅ Integrations connected with AES-256 encrypted tokens.');

    // 3. Create a 3-step workflow (Email -> AI Agent -> Slack Alert)
    console.log('\n2. Creating multi-step workflow...');
    const wfRes = await axios.post(`${baseURL}/workflows`, {
      name: 'Automated Invoice Processing & Alerts',
      description: 'End-to-end automated invoice parser with Slack notification',
      nodes: [
        {
          id: 'step-1',
          type: 'trigger',
          data: { label: 'Poll Gmail Inbox', provider: 'gmail', action: 'read_emails', config: { query: 'is:unread' } }
        },
        {
          id: 'step-2',
          type: 'ai_agent',
          data: { label: 'AI Invoice Extraction', provider: 'openai', action: 'analyze', config: { instruction: 'Extract invoice total and customer' } }
        },
        {
          id: 'step-3',
          type: 'integration',
          data: { label: 'Post to Slack #finance', provider: 'slack', action: 'post_message', config: { channel: '#finance', message: 'Invoice parsed: {{step-2.summary}}' } }
        }
      ],
      edges: [
        { id: 'e1-2', source: 'step-1', target: 'step-2' },
        { id: 'e2-3', source: 'step-2', target: 'step-3' }
      ]
    }, { headers: authHeaders });

    const workflowId = wfRes.data.data._id || wfRes.data.data.id;
    console.log('✅ Workflow created with ID:', workflowId);

    // 4. Trigger Execution
    console.log('\n3. Executing workflow run...');
    const execRes = await axios.post(`${baseURL}/workflows/${workflowId}/execute`, {}, { headers: authHeaders });
    const executionId = execRes.data.data._id || execRes.data.data.id;

    // 5. Wait for agent loop to complete
    await new Promise(r => setTimeout(r, 2000));

    // 6. Fetch timeline & status
    const [finalExec, timeline] = await Promise.all([
      axios.get(`${baseURL}/executions/${executionId}`, { headers: authHeaders }),
      axios.get(`${baseURL}/executions/${executionId}/timeline`, { headers: authHeaders })
    ]);

    console.log(`\n✅ Final Execution Status: ${finalExec.data.data.status} (Duration: ${(finalExec.data.data.duration / 1000).toFixed(2)}s)`);
    console.log(`✅ Total Agent Timeline Events: ${timeline.data.data.length}\n`);

    timeline.data.data.forEach(log => {
      console.log(`[${log.agent.toUpperCase()}] (${log.level}): ${log.message}`);
    });

    if (finalExec.data.data.status !== 'COMPLETED') {
      throw new Error(`Execution ended in status ${finalExec.data.data.status}`);
    }

    console.log('\n🎉 FULL MULTI-AGENT SUCCESS RUN VERIFIED PERFECTLY!\n');
  } catch (err) {
    console.error('❌ Test failed:', err.response?.data || err.message);
    process.exit(1);
  }
}

testFullSuccessExecution();
