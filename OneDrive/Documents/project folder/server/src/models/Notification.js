const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const NotificationSchema = new mongoose.Schema({
  owner: { type: String, required: true },
  workflowId: { type: String, default: null },
  executionId: { type: String, default: null },
  type: {
    type: String,
    enum: ['info', 'success', 'warning', 'error', 'escalation'],
    default: 'info'
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseNotification = null;
try {
  MongooseNotification = mongoose.model('Notification', NotificationSchema);
} catch (e) {
  MongooseNotification = mongoose.models.Notification;
}

class NotificationModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('Notification') : MongooseNotification;
  }

  static find(query) {
    return this.getCollection().find(query);
  }

  static async create(data) {
    return this.getCollection().create(data);
  }

  static async findByIdAndUpdate(id, update, options) {
    return this.getCollection().findByIdAndUpdate(id, update, options);
  }

  static async updateMany(query, update) {
    // Handle for in-memory or mongo
    if (isInMemoryMode()) {
      const collection = getInMemoryModel('Notification');
      const docs = await collection.find(query).exec();
      for (const doc of docs) {
        await collection.findByIdAndUpdate(doc._id, update);
      }
      return { modifiedCount: docs.length };
    }
    return MongooseNotification.updateMany(query, update);
  }

  static async countDocuments(query) {
    return this.getCollection().countDocuments(query);
  }
}

module.exports = NotificationModel;
