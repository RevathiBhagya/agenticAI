const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const ExecutionLogSchema = new mongoose.Schema({
  executionId: { type: String, required: true, index: true },
  workflowId: { type: String, required: true },
  nodeId: { type: String, default: null },
  agent: {
    type: String,
    enum: ['planner', 'execution', 'validation', 'recovery', 'monitoring'],
    required: true
  },
  level: {
    type: String,
    enum: ['info', 'warning', 'error', 'success'],
    default: 'info'
  },
  message: { type: String, required: true },
  metadata: { type: Object, default: {} },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseExecutionLog = null;
try {
  MongooseExecutionLog = mongoose.model('ExecutionLog', ExecutionLogSchema);
} catch (e) {
  MongooseExecutionLog = mongoose.models.ExecutionLog;
}

class ExecutionLogModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('ExecutionLog') : MongooseExecutionLog;
  }

  static find(query) {
    return this.getCollection().find(query);
  }

  static async create(data) {
    return this.getCollection().create({
      ...data,
      timestamp: data.timestamp || new Date()
    });
  }

  static async deleteMany(query) {
    return this.getCollection().deleteMany(query);
  }
}

module.exports = ExecutionLogModel;
