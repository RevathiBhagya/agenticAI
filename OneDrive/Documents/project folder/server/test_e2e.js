const axios = require('axios');

async function testBackend() {
  const baseURL = 'http://localhost:5000/api';
  console.log('🧪 Starting End-to-End Backend Verification Tests...\n');

  try {
    // 1. Health check
    console.log('1. Testing GET /api/health...');
    const health = await axios.get(`${baseURL}/health`);
    console.log('✅ Health check passed:', health.data.status, '| DB:', health.data.database.databaseType);

    // 2. Auth Login with Seeded Demo Account
    console.log('\n2. Testing POST /api/auth/login (Seeded Operator)...');
    const loginRes = await axios.post(`${baseURL}/auth/login`, {
      email: 'operator@agentflow.io',
      password: 'Password123!'
    });
    const token = loginRes.data.data.token;
    console.log('✅ Login successful. JWT received. User:', loginRes.data.data.user.email);

    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. Auth Profile
    console.log('\n3. Testing GET /api/auth/me...');
    const meRes = await axios.get(`${baseURL}/auth/me`, { headers: authHeaders });
    console.log('✅ Profile authenticated:', meRes.data.data.name, `(${meRes.data.data.role})`);

    // 4. Generate Workflow from Prompt via AI / Semantic Rule Engine
    console.log('\n4. Testing POST /api/workflows/generate...');
    const genRes = await axios.post(
      `${baseURL}/workflows/generate`,
      { prompt: 'When an invoice email arrives in Gmail, extract line items with AI, and post alert to Slack #finance' },
      { headers: authHeaders }
    );
    console.log('✅ Workflow generated:', genRes.data.data.name);
    console.log('   Nodes generated:', genRes.data.data.nodes.map(n => `[${n.type}: ${n.data.label}]`).join(' -> '));

    // 5. Create / Save Workflow
    console.log('\n5. Testing POST /api/workflows...');
    const wfRes = await axios.post(
      `${baseURL}/workflows`,
      {
        name: genRes.data.data.name,
        description: genRes.data.data.description,
        nodes: genRes.data.data.nodes,
        edges: genRes.data.data.edges,
        tags: ['test', 'e2e']
      },
      { headers: authHeaders }
    );
    const workflowId = wfRes.data.data._id || wfRes.data.data.id;
    console.log('✅ Workflow saved with ID:', workflowId);

    // 6. Execute Workflow via Multi-Agent Chain
    console.log('\n6. Testing POST /api/workflows/:id/execute...');
    const execRes = await axios.post(
      `${baseURL}/workflows/${workflowId}/execute`,
      { inputs: { testRun: true, triggeredBy: 'E2E_Test' } },
      { headers: authHeaders }
    );
    const executionId = execRes.data.data._id || execRes.data.data.id;
    console.log('✅ Execution dispatched with ID:', executionId, '| Initial Status:', execRes.data.data.status);

    // 7. Wait and Poll Timeline
    console.log('\n7. Polling Multi-Agent Execution Timeline...');
    await new Promise(r => setTimeout(r, 2000));

    const timelineRes = await axios.get(`${baseURL}/executions/${executionId}/timeline`, { headers: authHeaders });
    console.log(`✅ Received ${timelineRes.data.data.length} Agent Timeline Events:`);
    timelineRes.data.data.forEach(log => {
      console.log(`   [${log.agent.toUpperCase()}] (${log.level}): ${log.message}`);
    });

    // 8. Integrations Status Check
    console.log('\n8. Testing GET /api/integrations/status...');
    const intRes = await axios.get(`${baseURL}/integrations/status`, { headers: authHeaders });
    console.log('✅ Integrations status checked:', Object.keys(intRes.data.data).join(', '));

    // 9. Dashboard stats
    console.log('\n9. Testing GET /api/workflows/dashboard...');
    const dashRes = await axios.get(`${baseURL}/workflows/dashboard`, { headers: authHeaders });
    console.log('✅ Dashboard Metrics:', dashRes.data.data.metrics);

    console.log('\n🎉 ALL E2E BACKEND VERIFICATION TESTS PASSED SUCCESSFULLY!\n');
  } catch (err) {
    console.error('❌ Test failed:', err.response?.data || err.message);
    process.exit(1);
  }
}

testBackend();
