const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const ExecutionSchema = new mongoose.Schema({
  workflowId: { type: String, required: true },
  workflowName: { type: String, default: 'Untitled Workflow' },
  owner: { type: String, required: true },
  workflowSnapshot: { type: Object, required: true }, // immutable snapshot of nodes & edges at run time
  status: {
    type: String,
    enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'RETRYING', 'PAUSED', 'CANCELLED'],
    default: 'PENDING'
  },
  currentNode: { type: String, default: null },
  stepIndex: { type: Number, default: 0 },
  totalSteps: { type: Number, default: 0 },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date, default: null },
  duration: { type: Number, default: 0 }, // in milliseconds
  inputs: { type: Object, default: {} },
  outputs: { type: Object, default: {} },
  error: { type: Object, default: null },
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 3 },
  agentPlan: { type: Array, default: [] },
  planConfidence: { type: Number, default: 1.0 },
  langGraph: { type: String, enum: ['available', 'not-installed'], default: 'available' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseExecution = null;
try {
  MongooseExecution = mongoose.model('Execution', ExecutionSchema);
} catch (e) {
  MongooseExecution = mongoose.models.Execution;
}

class ExecutionModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('Execution') : MongooseExecution;
  }

  static find(query) {
    return this.getCollection().find(query);
  }

  static async findOne(query) {
    return this.getCollection().findOne(query);
  }

  static async findById(id) {
    return this.getCollection().findById(id);
  }

  static async create(data) {
    return this.getCollection().create(data);
  }

  static async findByIdAndUpdate(id, update, options) {
    return this.getCollection().findByIdAndUpdate(id, update, options);
  }

  static async countDocuments(query) {
    return this.getCollection().countDocuments(query);
  }
}

module.exports = ExecutionModel;
