const ExecutionModel = require('../models/Execution');
const ExecutionLogModel = require('../models/ExecutionLog');
const WorkflowModel = require('../models/Workflow');
const orchestrator = require('../agents/orchestrator');
const { addExecutionJob } = require('../queues/executionQueue');

class ExecutionService {
  async listExecutions(userId, query = {}) {
    const filter = { owner: userId };
    if (query.status) filter.status = query.status;
    if (query.workflowId) filter.workflowId = query.workflowId;

    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const total = await ExecutionModel.countDocuments(filter);
    const executions = await ExecutionModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    return {
      items: executions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getExecutionById(userId, executionId) {
    const execution = await ExecutionModel.findById(executionId);
    if (!execution || execution.owner !== userId) {
      const err = new Error('Execution record not found.');
      err.statusCode = 404;
      err.code = 'EXECUTION_NOT_FOUND';
      throw err;
    }
    return execution;
  }

  async getExecutionTimeline(userId, executionId) {
    await this.getExecutionById(userId, executionId);
    const logs = await ExecutionLogModel.find({ executionId })
      .sort({ timestamp: 1 })
      .exec();
    return logs;
  }

  async startExecution(userId, workflowId, inputs = {}) {
    const workflow = await WorkflowModel.findById(workflowId);
    if (!workflow || workflow.owner !== userId) {
      const err = new Error('Workflow not found.');
      err.statusCode = 404;
      err.code = 'WORKFLOW_NOT_FOUND';
      throw err;
    }

    if (!workflow.nodes || workflow.nodes.length === 0) {
      const err = new Error('Cannot execute an empty workflow. Please add at least one node.');
      err.statusCode = 400;
      err.code = 'EMPTY_WORKFLOW';
      throw err;
    }

    // Create Execution Document with immutable snapshot
    const execution = await ExecutionModel.create({
      workflowId: workflow._id?.toString() || workflow.id?.toString(),
      workflowName: workflow.name,
      owner: userId,
      workflowSnapshot: {
        name: workflow.name,
        nodes: workflow.nodes,
        edges: workflow.edges,
        triggerConfig: workflow.triggerConfig
      },
      status: 'PENDING',
      inputs,
      outputs: {},
      retryCount: 0,
      totalSteps: workflow.nodes.length,
      startTime: new Date()
    });

    const executionId = execution._id?.toString() || execution.id?.toString();

    // Queue execution
    await addExecutionJob(executionId);

    return execution;
  }

  async pauseExecution(userId, executionId) {
    const execution = await this.getExecutionById(userId, executionId);
    if (execution.status !== 'RUNNING') {
      const err = new Error(`Cannot pause execution in status: ${execution.status}`);
      err.statusCode = 400;
      throw err;
    }
    orchestrator.pauseExecution(executionId);
    const updated = await ExecutionModel.findByIdAndUpdate(executionId, { status: 'PAUSED' }, { new: true });
    return updated;
  }

  async resumeExecution(userId, executionId) {
    const execution = await this.getExecutionById(userId, executionId);
    if (execution.status !== 'PAUSED') {
      const err = new Error(`Cannot resume execution in status: ${execution.status}`);
      err.statusCode = 400;
      throw err;
    }
    orchestrator.resumeExecution(executionId);
    const updated = await ExecutionModel.findByIdAndUpdate(executionId, { status: 'RUNNING' }, { new: true });
    return updated;
  }

  async cancelExecution(userId, executionId) {
    const execution = await this.getExecutionById(userId, executionId);
    if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(execution.status)) {
      const err = new Error(`Cannot cancel finished execution with status: ${execution.status}`);
      err.statusCode = 400;
      throw err;
    }
    orchestrator.cancelExecution(executionId);
    const updated = await ExecutionModel.findByIdAndUpdate(executionId, {
      status: 'CANCELLED',
      endTime: new Date()
    }, { new: true });
    return updated;
  }
}

module.exports = new ExecutionService();
