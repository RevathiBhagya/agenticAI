const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { getInMemoryModel, isInMemoryMode } = require('../config/db');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'operator'], default: 'operator' },
  lastLogin: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

let MongooseUser = null;
try {
  MongooseUser = mongoose.model('User', UserSchema);
} catch (e) {
  MongooseUser = mongoose.models.User;
}

class UserModel {
  static getCollection() {
    return isInMemoryMode() ? getInMemoryModel('User') : MongooseUser;
  }

  static async findOne(query, options = {}) {
    const collection = this.getCollection();
    if (isInMemoryMode()) return collection.findOne(query);

    const userQuery = collection.findOne(query);
    if (options.includePassword) userQuery.select('+password');
    return userQuery;
  }

  static async findById(id) {
    return this.getCollection().findById(id);
  }

  static async create(data) {
    if (data.password && !data.password.startsWith('$2a$') && !data.password.startsWith('$2b$')) {
      const salt = await bcrypt.genSalt(12);
      data.password = await bcrypt.hash(data.password, salt);
    }
    return this.getCollection().create(data);
  }

  static async findByIdAndUpdate(id, update, options) {
    return this.getCollection().findByIdAndUpdate(id, update, options);
  }

  static async countDocuments(query) {
    return this.getCollection().countDocuments(query);
  }

  static async comparePassword(candidatePassword, hashedPassword) {
    return bcrypt.compare(candidatePassword, hashedPassword);
  }
}

module.exports = UserModel;
