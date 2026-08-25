const ExecutionLogModel = require('../models/ExecutionLog');
const NotificationModel = require('../models/Notification');
const AgentMemoryModel = require('../models/AgentMemory');
const { emitAgentEvent, emitNotification } = require('../config/socket');

class MonitoringAgent {
  constructor() {
    this.name = 'monitoring';
  }

  async recordAgentEvent({
    executionId,
    workflowId,
    nodeId = null,
    agent, // planner, execution, validation, recovery, monitoring
    level = 'info', // info, warning, error, success
    message,
    metadata = {}
  }) {
    // 1. Persist to ExecutionLogs
    const log = await ExecutionLogModel.create({
      executionId,
      workflowId,
      nodeId,
      agent,
      level,
      message,
      metadata,
      timestamp: new Date()
    });

    // 2. Broadcast via Socket.IO
    emitAgentEvent(executionId, {
      executionId,
      workflowId,
      nodeId,
      agent,
      level,
      message,
      metadata,
      timestamp: log.timestamp || new Date()
    });

    return log;
  }

  async recordMemory(workflowId, executionId, agentId, key, value, confidenceScore = 1.0) {
    return AgentMemoryModel.create({
      workflowId,
      executionId,
      agentId,
      key,
      value,
      confidenceScore
    });
  }

  async createNotification(userId, { workflowId, executionId, type, title, message }) {
    const notification = await NotificationModel.create({
      owner: userId,
      workflowId,
      executionId,
      type,
      title,
      message,
      isRead: false
    });

    emitNotification(userId, notification);
    return notification;
  }
}

module.exports = new MonitoringAgent();
