const { Queue, Worker } = require('bullmq');
const env = require('../config/env');
const orchestrator = require('../agents/orchestrator');

let executionQueue = null;
let executionWorker = null;
let isRedisActive = false;

// In-Memory Task Queue for zero-external dependency local execution
class InMemoryQueue {
  constructor() {
    this.jobs = [];
    this.isProcessing = false;
  }

  async add(name, data) {
    const job = { id: 'job-' + Date.now(), name, data };
    this.jobs.push(job);
    this._processNext();
    return job;
  }

  async _processNext() {
    if (this.isProcessing || this.jobs.length === 0) return;
    this.isProcessing = true;
    const job = this.jobs.shift();
    try {
      if (job.name === 'run_workflow' && job.data?.executionId) {
        // Run asynchronously
        setTimeout(async () => {
          try {
            await orchestrator.run(job.data.executionId);
          } catch (err) {
            console.error(`In-memory execution failed for ${job.data.executionId}:`, err);
          }
        }, 100);
      }
    } finally {
      this.isProcessing = false;
      if (this.jobs.length > 0) {
        this._processNext();
      }
    }
  }
}

const memoryQueue = new InMemoryQueue();

function initQueue() {
  if (env.REDIS_URL && env.USE_IN_MEMORY_QUEUE === false) {
    try {
      console.log('🔄 Initializing BullMQ execution queue with Redis...');
      executionQueue = new Queue('workflow-executions', {
        connection: { url: env.REDIS_URL }
      });

      executionWorker = new Worker('workflow-executions', async (job) => {
        if (job.data?.executionId) {
          await orchestrator.run(job.data.executionId);
        }
      }, {
        connection: { url: env.REDIS_URL }
      });

      isRedisActive = true;
      console.log('✅ BullMQ queue initialized on Redis.');
      return;
    } catch (err) {
      console.warn(`⚠️ BullMQ init failed: ${err.message}. Falling back to in-memory queue.`);
    }
  }

  isRedisActive = false;
  console.log('⚡ Running background execution jobs with In-Memory Task Queue.');
}

async function addExecutionJob(executionId) {
  if (isRedisActive && executionQueue) {
    return executionQueue.add('run_workflow', { executionId }, {
      attempts: 1,
      removeOnComplete: true
    });
  }
  return memoryQueue.add('run_workflow', { executionId });
}

function getQueueStatus() {
  return {
    isRedis: isRedisActive,
    queueType: isRedisActive ? 'BullMQ (Redis)' : 'In-Memory Queue Engine'
  };
}

module.exports = {
  initQueue,
  addExecutionJob,
  getQueueStatus
};
