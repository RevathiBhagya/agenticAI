const plannerAgent = require('./plannerAgent');
const executionAgent = require('./executionAgent');
const validationAgent = require('./validationAgent');
const recoveryAgent = require('./recoveryAgent');
const monitoringAgent = require('./monitoringAgent');
const ExecutionModel = require('../models/Execution');

// Active runtime controller for in-flight pause/resume/cancel signals
const activeRuns = new Map();

class Orchestrator {
  checkLangGraphAvailability() {
    try {
      require.resolve('@langchain/langgraph');
      return 'available';
    } catch (e) {
      return 'not-installed';
    }
  }

  isCancelled(executionId) {
    const runState = activeRuns.get(executionId);
    return runState && runState.status === 'CANCELLED';
  }

  isPaused(executionId) {
    const runState = activeRuns.get(executionId);
    return runState && runState.status === 'PAUSED';
  }

  pauseExecution(executionId) {
    if (activeRuns.has(executionId)) {
      activeRuns.set(executionId, { ...activeRuns.get(executionId), status: 'PAUSED' });
    }
  }

  resumeExecution(executionId) {
    if (activeRuns.has(executionId)) {
      activeRuns.set(executionId, { ...activeRuns.get(executionId), status: 'RUNNING' });
    }
  }

  cancelExecution(executionId) {
    if (activeRuns.has(executionId)) {
      activeRuns.set(executionId, { ...activeRuns.get(executionId), status: 'CANCELLED' });
    }
  }

  async run(executionId) {
    const execution = await ExecutionModel.findById(executionId);
    if (!execution) {
      throw new Error(`Execution record ${executionId} not found.`);
    }

    const { workflowId, owner, workflowSnapshot, inputs = {} } = execution;
    const langGraphStatus = this.checkLangGraphAvailability();

    activeRuns.set(executionId, { status: 'RUNNING' });

    await ExecutionModel.findByIdAndUpdate(executionId, {
      status: 'RUNNING',
      startTime: new Date(),
      langGraph: langGraphStatus
    });

    await monitoringAgent.recordAgentEvent({
      executionId,
      workflowId,
      agent: 'monitoring',
      level: 'info',
      message: `Execution run started. Substrate status: LangGraph [${langGraphStatus}].`,
      metadata: { langGraph: langGraphStatus, inputs }
    });

    // 1. Planner Agent Phase
    await monitoringAgent.recordAgentEvent({
      executionId,
      workflowId,
      agent: 'planner',
      level: 'info',
      message: 'Planner Agent analyzing workflow graph DAG dependencies and node topology...',
      metadata: { nodeCount: workflowSnapshot.nodes?.length, edgeCount: workflowSnapshot.edges?.length }
    });

    const planResult = plannerAgent.plan(workflowSnapshot);
    if (!planResult.success || planResult.steps.length === 0) {
      const errMessage = planResult.error || 'Failed to construct valid DAG execution plan.';
      await monitoringAgent.recordAgentEvent({
        executionId,
        workflowId,
        agent: 'planner',
        level: 'error',
        message: errMessage
      });
      await ExecutionModel.findByIdAndUpdate(executionId, {
        status: 'FAILED',
        endTime: new Date(),
        error: { message: errMessage, category: 'PLANNING_ERROR' }
      });
      activeRuns.delete(executionId);
      return;
    }

    await ExecutionModel.findByIdAndUpdate(executionId, {
      agentPlan: planResult.steps,
      planConfidence: planResult.confidenceScore,
      totalSteps: planResult.totalSteps
    });

    await monitoringAgent.recordMemory(
      workflowId,
      executionId,
      'planner',
      'execution_plan',
      planResult.steps,
      planResult.confidenceScore
    );

    await monitoringAgent.recordAgentEvent({
      executionId,
      workflowId,
      agent: 'planner',
      level: 'success',
      message: `Planner Agent established topological execution chain with ${planResult.steps.length} steps (Confidence: ${(planResult.confidenceScore * 100).toFixed(0)}%).`,
      metadata: { steps: planResult.steps.map(s => s.label), confidenceScore: planResult.confidenceScore }
    });

    // 2. Sequential Agent Execution Loop
    let executionContext = { ...inputs };
    const stepOutputs = {};
    const startTime = Date.now();

    for (let i = 0; i < planResult.steps.length; i++) {
      const step = planResult.steps[i];

      // Check Pause / Cancel Status
      if (this.isCancelled(executionId)) {
        await monitoringAgent.recordAgentEvent({
          executionId,
          workflowId,
          nodeId: step.nodeId,
          agent: 'monitoring',
          level: 'warning',
          message: `Execution cancelled by operator at Step ${i + 1} (${step.label}).`
        });
        await ExecutionModel.findByIdAndUpdate(executionId, {
          status: 'CANCELLED',
          endTime: new Date(),
          duration: Date.now() - startTime
        });
        activeRuns.delete(executionId);
        return;
      }

      // Handle Pause Polling
      while (this.isPaused(executionId)) {
        await monitoringAgent.recordAgentEvent({
          executionId,
          workflowId,
          nodeId: step.nodeId,
          agent: 'monitoring',
          level: 'warning',
          message: `Execution currently PAUSED by operator. Waiting for resume signal...`
        });
        await ExecutionModel.findByIdAndUpdate(executionId, { status: 'PAUSED' });
        await new Promise(r => setTimeout(r, 2000));
        if (this.isCancelled(executionId)) break;
      }

      await ExecutionModel.findByIdAndUpdate(executionId, {
        currentNode: step.nodeId,
        stepIndex: i + 1,
        status: 'RUNNING'
      });

      await monitoringAgent.recordAgentEvent({
        executionId,
        workflowId,
        nodeId: step.nodeId,
        agent: 'execution',
        level: 'info',
        message: `Executing Step ${i + 1}/${planResult.totalSteps}: [${step.label}] via provider (${step.provider})...`,
        metadata: { action: step.action, type: step.type }
      });

      let stepOutput = null;
      let stepSuccess = false;
      let retriesLeft = 2;

      while (!stepSuccess && retriesLeft >= 0) {
        try {
          // Execution Agent Step
          stepOutput = await executionAgent.executeStep(step, executionContext, owner);

          // Validation Agent Phase
          await monitoringAgent.recordAgentEvent({
            executionId,
            workflowId,
            nodeId: step.nodeId,
            agent: 'validation',
            level: 'info',
            message: `Validation Agent verifying output payload schema for [${step.label}]...`,
            metadata: { outputKeys: Object.keys(stepOutput || {}) }
          });

          const validationResult = validationAgent.validateStepOutput(step, stepOutput);
          if (!validationResult.isValid) {
            const valError = new Error(validationResult.error);
            valError.code = 'MISSING_FIELDS';
            throw valError;
          }

          await monitoringAgent.recordAgentEvent({
            executionId,
            workflowId,
            nodeId: step.nodeId,
            agent: 'validation',
            level: 'success',
            message: `Validation Agent confirmed valid output fields for [${step.label}].`
          });

          stepSuccess = true;
          stepOutputs[step.nodeId] = stepOutput;
          executionContext[step.nodeId] = stepOutput;

          await monitoringAgent.recordAgentEvent({
            executionId,
            workflowId,
            nodeId: step.nodeId,
            agent: 'execution',
            level: 'success',
            message: `Step ${i + 1} [${step.label}] executed successfully.`,
            metadata: { resultSummary: stepOutput }
          });

        } catch (err) {
          // Recovery Agent Phase
          await monitoringAgent.recordAgentEvent({
            executionId,
            workflowId,
            nodeId: step.nodeId,
            agent: 'recovery',
            level: 'warning',
            message: `Recovery Agent analyzing failure on [${step.label}]: ${err.message}`,
            metadata: { errorCode: err.code }
          });

          const recoveryDecision = recoveryAgent.classifyError(err);

          await monitoringAgent.recordAgentEvent({
            executionId,
            workflowId,
            nodeId: step.nodeId,
            agent: 'recovery',
            level: recoveryDecision.action === 'escalate' ? 'error' : 'warning',
            message: `Recovery decision: [${recoveryDecision.category}] -> ${recoveryDecision.action.toUpperCase()}. ${recoveryDecision.reason}`,
            metadata: recoveryDecision
          });

          if (recoveryDecision.action === 'retry_with_backoff' && retriesLeft > 0) {
            retriesLeft--;
            const delay = recoveryAgent.calculateBackoff(2 - retriesLeft, recoveryDecision.backoffDelayMs);
            await monitoringAgent.recordAgentEvent({
              executionId,
              workflowId,
              nodeId: step.nodeId,
              agent: 'recovery',
              level: 'info',
              message: `Retrying step in ${delay}ms (${retriesLeft} retries remaining)...`
            });
            await ExecutionModel.findByIdAndUpdate(executionId, { status: 'RETRYING' });
            await new Promise(r => setTimeout(r, delay));
          } else {
            // Fatal Escalation
            const finalError = {
              nodeId: step.nodeId,
              label: step.label,
              message: err.message,
              category: recoveryDecision.category,
              escalatedAt: new Date().toISOString()
            };

            await ExecutionModel.findByIdAndUpdate(executionId, {
              status: 'FAILED',
              endTime: new Date(),
              duration: Date.now() - startTime,
              error: finalError,
              outputs: stepOutputs
            });

            await monitoringAgent.createNotification(owner, {
              workflowId,
              executionId,
              type: 'error',
              title: `Execution Failed: ${execution.workflowName}`,
              message: `Step ${step.label} failed with ${recoveryDecision.category}: ${err.message}`
            });

            activeRuns.delete(executionId);
            return;
          }
        }
      }
    }

    // 3. Completion Phase
    const totalDuration = Date.now() - startTime;
    await ExecutionModel.findByIdAndUpdate(executionId, {
      status: 'COMPLETED',
      endTime: new Date(),
      duration: totalDuration,
      outputs: stepOutputs
    });

    await monitoringAgent.recordAgentEvent({
      executionId,
      workflowId,
      agent: 'monitoring',
      level: 'success',
      message: `Workflow run completed successfully in ${(totalDuration / 1000).toFixed(2)}s. All agent assertions satisfied.`,
      metadata: { totalSteps: planResult.totalSteps, durationMs: totalDuration }
    });

    await monitoringAgent.createNotification(owner, {
      workflowId,
      executionId,
      type: 'success',
      title: `Execution Succeeded: ${execution.workflowName}`,
      message: `Completed ${planResult.totalSteps} steps in ${(totalDuration / 1000).toFixed(2)}s.`
    });

    activeRuns.delete(executionId);
  }
}

module.exports = new Orchestrator();
