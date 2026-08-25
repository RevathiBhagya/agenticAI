const WorkflowModel = require('../models/Workflow');
const ExecutionModel = require('../models/Execution');
const aiService = require('./aiService');

class WorkflowService {
  async getDashboardStats(userId) {
    const totalWorkflows = await WorkflowModel.countDocuments({ owner: userId });
    const activeWorkflows = await WorkflowModel.countDocuments({ owner: userId, status: 'active' });
    const totalExecutions = await ExecutionModel.countDocuments({ owner: userId });
    const completedExecutions = await ExecutionModel.countDocuments({ owner: userId, status: 'COMPLETED' });
    const failedExecutions = await ExecutionModel.countDocuments({ owner: userId, status: 'FAILED' });
    const runningExecutions = await ExecutionModel.countDocuments({ owner: userId, status: 'RUNNING' });

    const successRate = totalExecutions > 0 
      ? Math.round((completedExecutions / totalExecutions) * 100) 
      : 100;

    const recentWorkflows = await WorkflowModel.find({ owner: userId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .exec();

    const recentExecutions = await ExecutionModel.find({ owner: userId })
      .sort({ createdAt: -1 })
      .limit(6)
      .exec();

    return {
      metrics: {
        totalWorkflows,
        activeWorkflows,
        totalExecutions,
        completedExecutions,
        failedExecutions,
        runningExecutions,
        successRate
      },
      recentWorkflows,
      recentExecutions
    };
  }

  async listWorkflows(userId, query = {}) {
    const filter = { owner: userId };
    if (query.status) filter.status = query.status;
    if (query.search) {
      filter.name = { $regex: query.search, $options: 'i' };
    }

    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const total = await WorkflowModel.countDocuments(filter);
    const workflows = await WorkflowModel.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    return {
      items: workflows,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async getWorkflowById(userId, workflowId) {
    const workflow = await WorkflowModel.findById(workflowId);
    if (!workflow || workflow.owner !== userId) {
      const err = new Error('Workflow not found.');
      err.statusCode = 404;
      err.code = 'WORKFLOW_NOT_FOUND';
      throw err;
    }
    return workflow;
  }

  async createWorkflow(userId, data) {
    const workflow = await WorkflowModel.create({
      name: data.name || 'Untitled Workflow',
      description: data.description || '',
      owner: userId,
      status: data.status || 'active',
      triggerConfig: data.triggerConfig || { type: 'manual' },
      nodes: data.nodes || [],
      edges: data.edges || [],
      version: 1,
      tags: data.tags || []
    });
    return workflow;
  }

  async generateFromPrompt(userId, promptText) {
    const generated = await aiService.generateWorkflowFromPrompt(promptText);
    return {
      ...generated,
      owner: userId
    };
  }

  async updateWorkflow(userId, workflowId, updates) {
    const existing = await this.getWorkflowById(userId, workflowId);
    
    const updated = await WorkflowModel.findByIdAndUpdate(
      workflowId,
      {
        ...updates,
        version: (existing.version || 1) + 1,
        updatedAt: new Date()
      },
      { new: true }
    );
    return updated;
  }

  async duplicateWorkflow(userId, workflowId) {
    const source = await this.getWorkflowById(userId, workflowId);
    const duplicated = await WorkflowModel.create({
      name: `${source.name} (Copy)`,
      description: source.description,
      owner: userId,
      status: 'draft',
      triggerConfig: source.triggerConfig,
      nodes: source.nodes,
      edges: source.edges,
      version: 1,
      tags: [...(source.tags || []), 'clone']
    });
    return duplicated;
  }

  async deleteWorkflow(userId, workflowId) {
    await this.getWorkflowById(userId, workflowId);
    await WorkflowModel.findByIdAndDelete(workflowId);
    return { success: true, id: workflowId };
  }
}

module.exports = new WorkflowService();
