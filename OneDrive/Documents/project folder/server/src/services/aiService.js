const axios = require('axios');
const env = require('../config/env');

class AIService {
  async generateWorkflowFromPrompt(promptText) {
    if (!promptText || typeof promptText !== 'string' || promptText.trim().length === 0) {
      throw new Error('Prompt text cannot be empty.');
    }

    const trimmed = promptText.trim();

    // 1. Try OpenRouter if key is available
    if (env.OPENROUTER_API_KEY) {
      try {
        console.log('🤖 Generating workflow via OpenRouter API...');
        const result = await this._generateWithOpenRouter(trimmed);
        if (result && result.nodes && result.nodes.length > 0) {
          return { ...result, source: 'openrouter' };
        }
      } catch (err) {
        console.warn(`⚠️ OpenRouter generation failed: ${err.message}. Trying Gemini fallback...`);
      }
    }

    // 2. Try Google Gemini if key is available
    if (env.GEMINI_API_KEY) {
      try {
        console.log('🤖 Generating workflow via Google Gemini API...');
        const result = await this._generateWithGemini(trimmed);
        if (result && result.nodes && result.nodes.length > 0) {
          return { ...result, source: 'gemini' };
        }
      } catch (err) {
        console.warn(`⚠️ Gemini generation failed: ${err.message}. Trying Rule Engine fallback...`);
      }
    }

    // 3. Fallback to Deterministic Semantic Rule Engine
    console.log('🧠 Generating workflow via Deterministic Rule Engine...');
    const result = this._generateWithDeterministicEngine(trimmed);
    return { ...result, source: 'deterministic_engine' };
  }

  async _generateWithOpenRouter(prompt) {
    const systemPrompt = `You are an expert AI Operations Workflow Architect for Agentflow_AI.
Given a natural language automation request, generate a strictly formatted JSON object representing an executable DAG workflow.
The JSON MUST follow this exact structure:
{
  "name": "Short Descriptive Title",
  "description": "One sentence summary of the automation",
  "tags": ["tag1", "tag2"],
  "nodes": [
    {
      "id": "node-1",
      "type": "trigger" | "ai_agent" | "integration" | "transform" | "condition",
      "position": { "x": 250, "y": 100 },
      "data": {
        "label": "Node Label",
        "provider": "gmail" | "slack" | "discord" | "google-sheets" | "openai" | "system",
        "action": "send_email" | "read_emails" | "post_message" | "append_row" | "read_range" | "analyze" | "transform_data" | "filter",
        "config": { ...any key-value parameters like to, subject, channel, prompt, spreadsheetId... },
        "description": "What this step does"
      }
    }
  ],
  "edges": [
    {
      "id": "e1-2",
      "source": "node-1",
      "target": "node-2",
      "animated": true,
      "label": "on success"
    }
  ]
}
Nodes must be vertically or horizontally sequenced with spacing (e.g. y = 100, 220, 340...). Return ONLY valid JSON, no markdown backticks.`;

    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2
      },
      {
        headers: {
          Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 25000
      }
    );

    const rawText = response.data.choices?.[0]?.message?.content || '';
    const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  }

  async _generateWithGemini(prompt) {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${env.GEMINI_API_KEY}`;
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Generate an Agentflow_AI workflow JSON graph for this prompt: "${prompt}". Return ONLY pure JSON matching { name, description, tags, nodes: [{ id, type, position: {x, y}, data: { label, provider, action, config, description } }], edges: [{ id, source, target, animated: true }] }`
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json'
      }
    };

    const response = await axios.post(geminiUrl, payload, { timeout: 20000 });
    const contentText = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
    return JSON.parse(contentText);
  }

  _generateWithDeterministicEngine(prompt) {
    const lower = prompt.toLowerCase();
    const nodes = [];
    const edges = [];
    let yPos = 80;
    let step = 1;

    const addNode = (type, label, provider, action, config, description) => {
      const id = `node-${step}`;
      nodes.push({
        id,
        type,
        position: { x: 280, y: yPos },
        data: {
          label,
          provider,
          action,
          config,
          description,
          status: 'idle'
        }
      });
      if (step > 1) {
        const prevId = `node-${step - 1}`;
        edges.push({
          id: `e-${prevId}-${id}`,
          source: prevId,
          target: id,
          animated: true,
          label: 'next'
        });
      }
      yPos += 140;
      step++;
      return id;
    };

    // Detect Triggers
    if (lower.includes('email') || lower.includes('gmail') || lower.includes('inbox') || lower.includes('invoice')) {
      addNode(
        'trigger',
        'Incoming Email Trigger',
        'gmail',
        'read_emails',
        { query: 'is:unread label:inbox', maxResults: 10 },
        'Polls Gmail for newly received unread emails.'
      );
    } else if (lower.includes('sheet') || lower.includes('row')) {
      addNode(
        'trigger',
        'Google Sheets Row Trigger',
        'google-sheets',
        'read_range',
        { spreadsheetId: 'SPREADSHEET_ID_HERE', range: 'Sheet1!A2:E' },
        'Listens for newly appended rows in Google Sheets.'
      );
    } else {
      addNode(
        'trigger',
        'Manual Webhook Trigger',
        'system',
        'webhook_receive',
        { payloadSchema: { customer: 'string', amount: 'number' } },
        'Accepts incoming payloads via manual operator run or HTTP webhook.'
      );
    }

    // Detect AI Analysis / Extraction
    if (lower.includes('ai') || lower.includes('extract') || lower.includes('parse') || lower.includes('summarize') || lower.includes('invoice') || lower.includes('classify')) {
      addNode(
        'ai_agent',
        'AI Intelligent Extraction Agent',
        'openai',
        'analyze',
        {
          instruction: 'Extract key operational entities, sentiment, priority level, and summary points from previous step data.',
          outputFormat: 'json'
        },
        'Uses LLM to parse and structure unstructured input data.'
      );
    }

    // Detect Data Transformation
    if (lower.includes('format') || lower.includes('transform') || lower.includes('filter') || lower.includes('calculate')) {
      addNode(
        'transform',
        'Data Formatter & Validator',
        'system',
        'transform_data',
        {
          mapping: { formattedDate: '$now', status: 'PROCESSED', priority: 'HIGH' }
        },
        'Transforms payload into standardized downstream payload format.'
      );
    }

    // Detect Slack
    if (lower.includes('slack') || (!lower.includes('discord') && !lower.includes('sheet') && lower.includes('alert'))) {
      const channel = lower.match(/#[a-z0-9_-]+/)?.[0] || '#operations-feed';
      addNode(
        'integration',
        'Post Slack Notification',
        'slack',
        'post_message',
        {
          channel,
          message: '🚀 *Automated Alert:* New operational event parsed successfully by Agentflow_AI.'
        },
        `Dispatches rich notification card to Slack channel ${channel}.`
      );
    }

    // Detect Discord
    if (lower.includes('discord')) {
      addNode(
        'integration',
        'Post Discord Webhook',
        'discord',
        'post_message',
        {
          content: '⚡ **Agentflow Dispatch:** Workflow event verified and executed.',
          title: 'Operations Event'
        },
        'Sends formatted embed message to Discord channel.'
      );
    }

    // Detect Google Sheets Append
    if (lower.includes('sheet') || lower.includes('row') || lower.includes('log') || lower.includes('record')) {
      addNode(
        'integration',
        'Append to Google Sheets',
        'google-sheets',
        'append_row',
        {
          spreadsheetId: 'OPERATIONS_AUDIT_SHEET_ID',
          range: 'Sheet1!A:E',
          values: ['{{node-1.from}}', '{{node-2.summary}}', 'COMPLETED', '{{$now}}']
        },
        'Appends execution record row into Google Sheets audit log.'
      );
    }

    // Detect Email Send
    if (lower.includes('send email') || lower.includes('send mail') || lower.includes('reply') || lower.includes('notify user')) {
      addNode(
        'integration',
        'Send Confirmation Email',
        'gmail',
        'send_email',
        {
          to: 'customer@example.com',
          subject: 'Your Request has been Processed',
          body: '<p>Hello, your automated workflow completed successfully.</p>'
        },
        'Sends final confirmation email to recipient.'
      );
    }

    // If only 1 node was generated, add default action
    if (nodes.length === 1) {
      addNode(
        'integration',
        'Send Slack Notification',
        'slack',
        'post_message',
        {
          channel: '#alerts',
          message: 'Automation event executed successfully.'
        },
        'Posts status update to Slack.'
      );
    }

    const titleWords = prompt.slice(0, 45).trim();
    const name = titleWords.charAt(0).toUpperCase() + titleWords.slice(1) + (titleWords.length >= 45 ? '...' : '');

    return {
      name: name || 'Automated Operations Workflow',
      description: `Automated graph created from natural language prompt: "${prompt}"`,
      tags: ['ai-generated', 'automation', 'operations'],
      nodes,
      edges
    };
  }
}

module.exports = new AIService();
