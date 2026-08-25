# Agentflow_AI Deployment Guide

This guide deploys the existing monorepo with the backend on Render and the frontend on Vercel. The application requirements and architecture are defined in [spec.md](spec.md).

## 1. Before pushing to Git

Run these commands from this project directory, not from `C:\Users\hp`:

```powershell
Set-Location "C:\Users\hp\OneDrive\Documents\project folder"
git init
git add .
git status
git commit -m "Initial Agentflow AI platform"
```

Create an empty repository on GitHub, then connect and push it:

```powershell
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repository>.git
git push -u origin main
```

The project `.gitignore` excludes `server/.env`, `client/.env.local`, dependency folders, Next.js build output, logs, and editor files. Never commit API keys, OAuth secrets, JWT secrets, encryption keys, or MongoDB credentials.

If a secret was previously committed, rotating it is not enough by itself. Remove it from Git history with a history-cleaning tool and rotate the exposed credential.

## 2. Configure MongoDB Atlas

1. Open MongoDB Atlas and create or select your cluster.
2. Create a database user with read/write access to the application database.
3. Under **Network Access**, add the Render outbound IP range. For an initial test, `0.0.0.0/0` works but is less restrictive; use stronger network controls for production.
4. Copy the driver connection string.
5. Replace the username, password, and database name. URL-encode special characters in the password.

Example:

```text
mongodb+srv://<username>:<password>@<cluster>.mongodb.net/agentflow?retryWrites=true&w=majority
```

## 3. Deploy the backend to Render

Create a new **Web Service** in Render and select the GitHub repository.

Use these settings:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Runtime | `Node` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
|

Render provides a public URL similar to:

```text
https://agentflow-api.onrender.com
```

### Backend environment variables

Add these in Render under **Environment**. Do not paste production secrets into Git.

```env
NODE_ENV=production
PORT=10000
CLIENT_URL=https://<your-vercel-domain>.vercel.app
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/agentflow?retryWrites=true&w=majority
USE_IN_MEMORY_DB=false
JWT_SECRET=<long-random-production-secret>
JWT_EXPIRES_IN=7d
CREDENTIAL_ENCRYPTION_KEY=<64-hexadecimal-characters>
REDIS_URL=
USE_IN_MEMORY_QUEUE=true
OPENROUTER_API_KEY=
OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free
GEMINI_API_KEY=
```

`CREDENTIAL_ENCRYPTION_KEY` must represent 32 bytes, normally as 64 hexadecimal characters. Generate one locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use Render Redis or another Redis provider later by setting `REDIS_URL` and `USE_IN_MEMORY_QUEUE=false`. The in-memory queue is acceptable for a basic deployment but is not durable across restarts.

### Verify the backend

After Render finishes deploying, open:

```text
https://<your-render-service>.onrender.com/api/health
```

The response should show:

```json
{
  "status": "healthy",
  "database": {
    "databaseType": "mongodb",
    "isInMemory": false
  }
}
```

If it reports `in-memory-store`, check `MONGODB_URI`, `USE_IN_MEMORY_DB`, Atlas Network Access, and the database user password in Render.

## 4. Deploy the frontend to Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `client`.
3. Keep the framework preset as **Next.js**.
4. Vercel should detect the existing build configuration automatically.
5. Deploy after adding the environment variables below.

Vercel environment variables:

```env
NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api
NEXT_PUBLIC_SOCKET_URL=https://<your-render-service>.onrender.com
```

Set them for **Production**, and also for **Preview** if preview deployments should use the backend.

The frontend build command is:

```powershell
npm run build
```

The Vercel deployment URL will look like:

```text
https://<your-vercel-domain>.vercel.app
```

## 5. Update backend CORS and OAuth URLs

After Vercel gives you the final domain, update Render's `CLIENT_URL` to that exact origin, without a trailing slash:

```env
CLIENT_URL=https://<your-vercel-domain>.vercel.app
```

If you enable OAuth integrations, configure each provider's callback URL with the Render backend URL:

```text
https://<your-render-service>.onrender.com/api/integrations/oauth/gmail/callback
https://<your-render-service>.onrender.com/api/integrations/oauth/slack/callback
https://<your-render-service>.onrender.com/api/integrations/oauth/discord/callback
https://<your-render-service>.onrender.com/api/integrations/oauth/google-sheets/callback
```

Set the corresponding client IDs, client secrets, redirect URIs, and Discord bot token in Render. Redeploy the backend after changing environment variables.

## 6. Post-deployment checks

1. Open the Vercel URL and register or sign in.
2. Confirm dashboard data loads without an Axios network error.
3. Create a workflow from `/workflows/builder`.
4. Execute it and confirm the timeline appears under `/executions`.
5. Confirm Socket.IO events arrive in the execution detail page.
6. Open the integrations page and verify disconnected providers show a clear status.
7. Check Render logs for startup errors and `/api/health` for database status.

The local demo account is intended for development only:

```text
Email: operator@agentflow.io
Password: Password123!
```

Change or remove any seeded demo behavior before using the deployment with real users.

## Troubleshooting

### `EADDRINUSE`

A local process already owns port `3000` or `5000`. Find it with:

```powershell
Get-NetTCPConnection -LocalPort 3000,5000 -State Listen
```

Stop the reported process, or use a different local port.

### Axios `Network Error`

Make sure the backend is running and that Vercel's `NEXT_PUBLIC_API_URL` points to the Render URL including `/api`. Also confirm Render's `CLIENT_URL` exactly matches the Vercel origin.

### Render uses the in-memory database

Verify that `MONGODB_URI` is set in Render, `USE_IN_MEMORY_DB=false`, the Atlas IP access rule permits Render, and the URI password is URL-encoded.

### Socket.IO does not connect

Set `NEXT_PUBLIC_SOCKET_URL` to the Render origin without `/api`, ensure the Render service is a Web Service rather than a static service, and check the browser and Render logs for CORS errors.
