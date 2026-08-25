const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const AgentMemorySchema = new mongoose.Schema({
  workflowId: { type: String, required: true },
  executionId: { type: String, required: true, index: true },
  agentId: { type: String, required: true }, // planner, execution, validation, recovery, monitoring
  key: { type: String, required: true },
  value: { type: Object, required: true },
  confidenceScore: { type: Number, default: 1.0 },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseAgentMemory = null;
try {
  MongooseAgentMemory = mongoose.model('AgentMemory', AgentMemorySchema);
} catch (e) {
  MongooseAgentMemory = mongoose.models.AgentMemory;
}

class AgentMemoryModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('AgentMemory') : MongooseAgentMemory;
  }

  static find(query) {
    return this.getCollection().find(query);
  }

  static async create(data) {
    return this.getCollection().create(data);
  }

  static async deleteMany(query) {
    return this.getCollection().deleteMany(query);
  }
}

module.exports = AgentMemoryModel;
