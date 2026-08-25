const jwt = require('jsonwebtoken');
const env = require('../config/env');
const UserModel = require('../models/User');

async function protect(req, res, next) {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'No authentication token provided.' }
      });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await UserModel.findById(decoded.id || decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'The user belonging to this token no longer exists.' }
      });
    }

    req.user = {
      id: user._id?.toString() || user.id?.toString(),
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Token is invalid or has expired.' }
    });
  }
}

function restrictTo(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' }
      });
    }
    next();
  };
}

module.exports = {
  protect,
  restrictTo
};
