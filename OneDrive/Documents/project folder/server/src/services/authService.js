const jwt = require('jsonwebtoken');
const UserModel = require('../models/User');
const env = require('../config/env');

class AuthService {
  generateToken(user) {
    const userId = user._id?.toString() || user.id?.toString();
    return jwt.sign(
      {
        id: userId,
        userId: userId,
        email: user.email,
        role: user.role
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN }
    );
  }

  async register({ name, email, password, role = 'operator' }) {
    const existing = await UserModel.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      const error = new Error('An account with this email already exists.');
      error.statusCode = 409;
      error.code = 'EMAIL_ALREADY_EXISTS';
      throw error;
    }

    const user = await UserModel.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: ['admin', 'operator'].includes(role) ? role : 'operator'
    });

    const token = this.generateToken(user);
    return {
      token,
      user: {
        id: user._id?.toString() || user.id?.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    };
  }

  async login({ email, password }) {
    const user = await UserModel.findOne(
      { email: email.toLowerCase().trim() },
      { includePassword: true }
    );
    if (!user) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    const isMatch = await UserModel.comparePassword(password, user.password);
    if (!isMatch) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      error.code = 'INVALID_CREDENTIALS';
      throw error;
    }

    // Update lastLogin
    await UserModel.findByIdAndUpdate(user._id || user.id, { lastLogin: new Date() });

    const token = this.generateToken(user);
    return {
      token,
      user: {
        id: user._id?.toString() || user.id?.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        lastLogin: new Date()
      }
    };
  }

  async getUserProfile(userId) {
    const user = await UserModel.findById(userId);
    if (!user) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      error.code = 'USER_NOT_FOUND';
      throw error;
    }

    return {
      id: user._id?.toString() || user.id?.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt
    };
  }

  async seedDefaultUsersIfEmpty() {
    const count = await UserModel.countDocuments();
    if (count === 0) {
      console.log('🌱 Seeding demo operator user...');
      await this.register({
        name: 'Lead Operator',
        email: 'operator@agentflow.io',
        password: 'Password123!',
        role: 'admin'
      });
      console.log('✅ Demo user created: operator@agentflow.io / Password123!');
    }
  }
}

module.exports = new AuthService();
