const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const WorkflowSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  owner: { type: String, required: true }, // User ID / Email
  status: { type: String, enum: ['draft', 'active', 'paused', 'archived'], default: 'active' },
  triggerConfig: {
    type: { type: String, default: 'manual' }, // manual, schedule, webhook, event
    schedule: { type: String, default: '' },
    eventSource: { type: String, default: '' }
  },
  nodes: { type: Array, default: [] },
  edges: { type: Array, default: [] },
  version: { type: Number, default: 1 },
  tags: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseWorkflow = null;
try {
  MongooseWorkflow = mongoose.model('Workflow', WorkflowSchema);
} catch (e) {
  MongooseWorkflow = mongoose.models.Workflow;
}

class WorkflowModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('Workflow') : MongooseWorkflow;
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

  static async findByIdAndDelete(id) {
    return this.getCollection().findByIdAndDelete(id);
  }

  static async countDocuments(query) {
    return this.getCollection().countDocuments(query);
  }
}

module.exports = WorkflowModel;
