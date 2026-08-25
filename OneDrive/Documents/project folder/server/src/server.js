const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');

const env = require('./config/env');
const { connectDB, getDatabaseStatus } = require('./config/db');
const { initSocket } = require('./config/socket');
const { initQueue, getQueueStatus } = require('./queues/executionQueue');
const authService = require('./services/authService');

const authRoutes = require('./routes/authRoutes');
const workflowRoutes = require('./routes/workflowRoutes');
const executionRoutes = require('./routes/executionRoutes');
const integrationRoutes = require('./routes/integrationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const { errorHandler, notFoundHandler } = require('./middlewares/errorMiddleware');
const { apiLimiter } = require('./middlewares/rateLimiter');

const app = express();
const httpServer = http.createServer(app);

// Security & Middleware
app.use(helmet({
  crossOriginResourcePolicy: false
}));

app.use(cors({
  origin: env.CLIENT_URL ? [env.CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'] : '*',
  credentials: true
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Global API rate limiter
app.use('/api/', apiLimiter);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: getDatabaseStatus(),
    queue: getQueueStatus(),
    environment: env.NODE_ENV
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/executions', executionRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/notifications', notificationRoutes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize Services and Start Server
async function startServer() {
  try {
    console.log('🚀 Initializing Agentflow_AI Server...');
    
    // Connect Database (MongoDB with In-Memory fallback)
    await connectDB();

    // Seed default operator user if store is empty
    await authService.seedDefaultUsersIfEmpty();

    // Initialize Socket.IO
    initSocket(httpServer, env.CLIENT_URL);
    console.log('🔌 Socket.IO initialized for real-time agent telemetry.');

    // Initialize Queue (BullMQ with In-Memory fallback)
    initQueue();

    httpServer.listen(env.PORT, () => {
      console.log(`\n=================================================`);
      console.log(`🤖 Agentflow_AI Server Running on Port ${env.PORT}`);
      console.log(`🌐 Health Check: http://localhost:${env.PORT}/api/health`);
      console.log(`=================================================\n`);
    });
  } catch (err) {
    console.error('❌ Server startup error:', err);
    process.exit(1);
  }
}

startServer();

module.exports = { app, httpServer };
