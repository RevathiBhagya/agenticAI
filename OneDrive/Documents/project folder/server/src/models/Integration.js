const mongoose = require('mongoose');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const IntegrationSchema = new mongoose.Schema({
  owner: { type: String, required: true }, // User ID / Email
  provider: {
    type: String,
    enum: ['gmail', 'slack', 'discord', 'google-sheets', 'openrouter', 'gemini'],
    required: true
  },
  isConnected: { type: Boolean, default: false },
  accountEmail: { type: String, default: '' },
  accountName: { type: String, default: '' },
  scopes: { type: [String], default: [] },
  encryptedAccessToken: { type: String, default: '' },
  encryptedRefreshToken: { type: String, default: '' },
  encryptedApiKey: { type: String, default: '' },
  tokenIv: { type: String, default: '' },
  tokenTag: { type: String, default: '' },
  refreshTokenIv: { type: String, default: '' },
  refreshTokenTag: { type: String, default: '' },
  expiresAt: { type: Date, default: null },
  lastTestedAt: { type: Date, default: null },
  healthStatus: { type: String, enum: ['HEALTHY', 'EXPIRED', 'ERROR', 'DISCONNECTED'], default: 'DISCONNECTED' },
  metadata: { type: Object, default: {} },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

let MongooseIntegration = null;
try {
  MongooseIntegration = mongoose.model('Integration', IntegrationSchema);
} catch (e) {
  MongooseIntegration = mongoose.models.Integration;
}

class IntegrationModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('Integration') : MongooseIntegration;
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

  static async updateOne(query, update) {
    return this.getCollection().updateOne(query, update);
  }
}

module.exports = IntegrationModel;
