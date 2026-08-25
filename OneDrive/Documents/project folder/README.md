# Agentflow_AI: Autonomous Multi-Agent AI Operations & Visual Workflow Automation Platform

[![Next.js](https://img.shields.io/badge/Frontend-Next.js%20(Pages%20Router)-black?style=flat&logo=next.js)](https://nextjs.org/)
[![React Flow](https://img.shields.io/badge/Canvas-React%20Flow%20(@xyflow/react)-blue?style=flat)](https://reactflow.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2F%20Express-green?style=flat&logo=node.js)](https://nodejs.org/)
[![Socket.IO](https://img.shields.io/badge/Real--Time-Socket.IO-010101?style=flat&logo=socket.io)](https://socket.io/)
[![Security](https://img.shields.io/badge/Security-AES--256--GCM%20%2B%20Bcrypt%20Cost%2012-red?style=flat)](https://nodejs.org/api/crypto.html)

**Agentflow_AI** is a full-stack AI Operations Automation Platform that lets operators describe complex business automations in natural language, automatically materializes them as executable visual DAG graphs, and executes them through an autonomous chain of specialized AI agents.

---

## 🌟 Key Platform Capabilities

- 🪄 **Natural Language Prompt-to-Workflow Generation**: Turn plain English operational prompts into fully configured DAG visual graphs with automatic fallback to semantic rule engines when AI API keys are not supplied.
- 🎨 **Visual DAG Studio (React Flow)**: Interactive canvas with drag-and-drop node palettes, dynamic edge connections, animated execution handles, and a right-hand configuration panel.
- 🤖 **5-Stage Autonomous Multi-Agent Chain**:
  1. **Planner Agent**: Performs DAG dependency validation, topological sort, and computes plan confidence scores.
  2. **Execution Agent**: Runs each node step, resolves forward-fed variables (`{{node-1.summary}}`), and executes third-party integrations or AI providers.
  3. **Validation Agent**: Performs strict schema and required-field assertions on step outputs.
  4. **Recovery Agent**: Autonomous error classification (`AUTH_EXPIRED`, `RATE_LIMIT`, `TRANSIENT`, `MISSING_FIELDS`, `API_FAILURE`) with exponential backoff retry or escalation.
  5. **Monitoring Agent**: Emits real-time telemetry events via Socket.IO and writes auditable timeline logs.
- 🔒 **Third-Party OAuth & Bot Integrations**: Native support for **Gmail**, **Slack**, **Discord**, and **Google Sheets** with application-level **AES-256-GCM token encryption at rest**.
- ⚡ **Zero-Dependency Local Fallbacks**: Built-in In-Memory document store and In-Memory task queues guarantee that the entire platform runs immediately out-of-the-box on local developer machines without requiring Docker, MongoDB, or Redis to be installed.

---

## 🏗️ Architecture & Folder Structure

```
.
├── client/                     # Next.js Pages Router Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShell/       # Sidebar, header, live notifications drawer
│   │   │   ├── MetricGrid/     # Real-time dashboard KPI metrics
│   │   │   ├── NodePalette/    # Draggable trigger & action nodes
│   │   │   ├── NodeConfigPanel/# Right-hand node parameters editor
│   │   │   ├── WorkflowCanvas/ # React Flow graph canvas
│   │   │   └── ProtectedRoute/ # Authentication guard
│   │   ├── pages/
│   │   │   ├── _app.js         # Global styles & auth initialization
│   │   │   ├── index.js        # Showcase landing page
│   │   │   ├── login.js        # Operator sign in
│   │   │   ├── register.js     # User registration
│   │   │   ├── dashboard.js    # Central operations console
│   │   │   ├── integrations.js # Third-party OAuth connection manager
│   │   │   ├── settings.js     # Profile, crypto & system diagnostics
│   │   │   ├── executions/
│   │   │   │   ├── index.js    # Execution run history & status table
│   │   │   │   └── [id].js     # Live Socket.IO timeline & agent logs
│   │   │   └── workflows/
│   │   │       ├── index.js    # Workflows catalog & search
│   │   │       ├── builder.js  # AI prompt-to-graph builder
│   │   │       └── [id].js     # Interactive DAG visual editor
│   │   ├── store/
│   │   │   ├── authStore.js    # Zustand auth store with localStorage
│   │   │   └── workflowStore.js# Zustand visual canvas & execution state
│   │   └── services/
│   │       ├── api.js          # Axios instance with JWT interceptors
│   │       └── socket.js       # Socket.IO room manager & event listeners
│   └── tailwind.config.js      # Dark operator-console theme
│
├── server/                     # Node.js & Express Backend
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js          # Central environment config
│   │   │   ├── db.js           # MongoDB connection + In-Memory fallback
│   │   │   └── socket.js       # Socket.IO server & broadcast channels
│   │   ├── agents/
│   │   │   ├── orchestrator.js # Agent loop & lifecycle (pause/resume/cancel)
│   │   │   ├── plannerAgent.js # DAG ordering & confidence score
│   │   │   ├── executionAgent.js # Node execution & variable resolution
│   │   │   ├── validationAgent.js # Output validation
│   │   │   ├── recoveryAgent.js # Error classification & retry backoff
│   │   │   └── monitoringAgent.js # Telemetry logging & notifications
│   │   ├── integrations/
│   │   │   ├── baseIntegration.js # Standard integration interface
│   │   │   ├── gmailIntegration.js # Gmail send/read
│   │   │   ├── slackIntegration.js # Slack channel post
│   │   │   ├── discordIntegration.js # Discord embeds & webhooks
│   │   │   └── googleSheetsIntegration.js # Sheets append & read
│   │   ├── models/
│   │   │   ├── User.js         # User model with bcrypt cost 12
│   │   │   ├── Workflow.js     # DAG workflow blueprints
│   │   │   ├── Execution.js    # Immutable execution run snapshot
│   │   │   ├── ExecutionLog.js # Granular agent event logs
│   │   │   ├── Integration.js  # AES-256 encrypted credentials
│   │   │   ├── Notification.js # System & operator alerts
│   │   │   └── AgentMemory.js  # Cross-step agent context
│   │   ├── queues/
│   │   │   └── executionQueue.js # BullMQ on Redis + In-Memory queue fallback
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── workflowService.js
│   │   │   ├── executionService.js
│   │   │   ├── aiService.js    # OpenRouter + Gemini + Rule Engine fallback
│   │   │   ├── integrationService.js # AES-256-GCM encryption & OAuth
│   │   │   └── notificationService.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── workflowController.js
│   │   │   ├── executionController.js
│   │   │   └── integrationController.js
│   │   └── routes/
│   │       ├── authRoutes.js
│   │       ├── workflowRoutes.js
│   │       ├── executionRoutes.js
│   │       ├── integrationRoutes.js
│   │       └── notificationRoutes.js
│   └── server.js               # Main HTTP & Socket.IO server entrypoint
│
└── spec.md                     # Single source of truth specifications
```

---

## Local Setup

### Prerequisites
- Node.js 18 or newer. Node.js 22 has been verified.
- npm 9 or newer.
- MongoDB and Redis are optional. Local development uses in-memory fallbacks when they are not configured.

---

### Install dependencies
From the project root, run:

```powershell
npm run install:all
```

Or install each workspace separately with `npm install` inside `server` and `client`.

---

### Configure environment variables

The repository includes local defaults in [server/.env](server/.env) and [client/.env.local](client/.env.local). No additional configuration is needed for the deterministic local demo.

For shared or production environments, replace the development `JWT_SECRET` and `CREDENTIAL_ENCRYPTION_KEY`. The encryption key must be a 32-byte key, represented by 64 hexadecimal characters.

#### Frontend Configuration (`client/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

---

AI generation uses OpenRouter first, Gemini second, and the deterministic rule-based builder when neither API key is set. OAuth client IDs, client secrets, redirect URIs, and the Discord bot token are optional and documented in [server/.env.example](server/.env.example).

### Run the platform

Run both applications from the root:

```powershell
npm run dev
```

The Windows-compatible root launcher starts the backend at `http://localhost:5000` and the frontend at `http://localhost:3000`. The backend health check is `http://localhost:5000/api/health`.

To run them in separate terminals:

```powershell
# Terminal 1
cd server
npm run dev
```

```powershell
# Terminal 2
cd client
npm run dev
```

---

## Demo account

When running in local mode, the backend automatically seeds a default operator account:

- **Email**: `operator@agentflow.io`
- **Password**: `Password123!`
- **Role**: `admin`

The in-memory data is reset when the backend process restarts.

## Verify the installation

With the backend running, execute the backend verification scripts from the root:

```powershell
node server/test_e2e.js
node server/test_full_success.js
```

Build the frontend for production:

```powershell
npm run build:client
```

Serve the built frontend with `npm run start --prefix client` while the backend is running.

---

## 💡 Quick Walkthrough: How to Test Automations

1. **Sign In**: Navigate to `http://localhost:3000/login` and sign in with the demo account.
2. **AI Prompt Builder**:
   - Click **"AI Graph Builder"** in the sidebar or navbar (`/workflows/builder`).
   - Enter a natural language automation prompt, e.g.:
     > *"When an invoice email arrives in Gmail, extract invoice items with AI, post a summary to Slack #finance, and append a record row to Google Sheets."*
   - Click **"Generate Workflow Graph"** and watch the multi-node DAG synthesize in real-time.
   - Click **"Save & Execute Run"**.
3. **Live Multi-Agent Timeline**:
   - The platform redirects to the execution detail page (`/executions/[id]`).
   - Watch the live Socket.IO stream as each agent executes:
     - 🔷 **Planner Agent**: Resolves DAG dependencies and emits plan confidence score.
     - 🟣 **Execution Agent**: Runs node logic and passes outputs forward.
     - 🟢 **Validation Agent**: Validates output fields and schema integrity.
     - 🟡 **Recovery Agent**: Handles retry backoff if errors occur.
     - 🔴 **Monitoring Agent**: Emits real-time telemetry and creates notifications.
   - Try the interactive **Pause**, **Resume**, and **Cancel** controls.
4. **Visual DAG Studio**:
   - Open `/workflows` and select any workflow to access `/workflows/[id]`.
   - Drag new triggers, actions, and transformers from the left **Node Palette**.
   - Click any node to customize parameters in the right **Node Configuration Panel**.
5. **Integrations**:
   - Open `/integrations` to test and manage OAuth connections for Gmail, Slack, Discord, and Google Sheets.

---

## 📡 REST API Reference

### Health & Auth
- `GET /api/health` — System heartbeat, database type, and queue engine status
- `POST /api/auth/register` — Register a new operator account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Fetch current user profile

### Workflows
- `GET /api/workflows/dashboard` — Aggregated KPI metrics and recent runs
- `GET /api/workflows` — List user workflows (supports `search` and `status`)
- `POST /api/workflows` — Create a new blank or custom workflow
- `POST /api/workflows/generate` — Generate DAG graph from natural language prompt
- `GET /api/workflows/:id` — Fetch single workflow details
- `PUT /api/workflows/:id` — Update workflow nodes, edges, and configuration
- `POST /api/workflows/:id/duplicate` — Clone an existing workflow
- `POST /api/workflows/:id/execute` — Trigger an execution run
- `DELETE /api/workflows/:id` — Delete a workflow

### Executions
- `GET /api/executions` — List execution history (with status filtering)
- `GET /api/executions/:id` — Fetch execution snapshot and status
- `GET /api/executions/:id/timeline` — Fetch granular agent event timeline
- `POST /api/executions/:id/pause` — Pause an active run
- `POST /api/executions/:id/resume` — Resume a paused run
- `POST /api/executions/:id/cancel` — Cancel an in-flight execution

### Integrations & Notifications
- `GET /api/integrations` — List all user integration connections
- `GET /api/integrations/status` — Live provider health check
- `GET /api/integrations/oauth/:provider/start` — Initiate OAuth 2.0 flow
- `GET /api/integrations/oauth/:provider/callback` — OAuth callback endpoint
- `POST /api/integrations` — Save manual API credentials (AES-256 encrypted)
- `POST /api/integrations/:provider/test` — Test provider connection
- `GET /api/notifications` — List operator notifications
- `POST /api/notifications/read-all` — Mark all notifications as read
