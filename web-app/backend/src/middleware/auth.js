const jwt = require('jsonwebtoken');
const { findUserById } = require('../services/database');
const logger = require('../utils/logger');

/**
 * Authentication middleware
 * Verifies JWT token and attaches user data to request
 */
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      
      // Find user
      const user = await findUserById(decoded.userId);
      
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token. User not found.'
        });
      }

      // Check if user is active
      if (user.status === 'inactive' || user.status === 'suspended') {
        return res.status(401).json({
          success: false,
          message: 'Account is inactive or suspended.'
        });
      }

      // Attach user to request
      req.user = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role || 'user',
        company: user.company,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      };

      next();
    } catch (jwtError) {
      logger.error('JWT verification failed:', jwtError);
      
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired. Please login again.'
        });
      }
      
      if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token.'
        });
      }
      
      return res.status(401).json({
        success: false,
        message: 'Token verification failed.'
      });
    }
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

/**
 * Optional authentication middleware
 * Attaches user data if token is provided, but doesn't require it
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // Continue without user data
    }

    const token = authHeader.substring(7);

    if (!token) {
      return next(); // Continue without user data
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const user = await findUserById(decoded.userId);
      
      if (user && user.status !== 'inactive' && user.status !== 'suspended') {
        req.user = {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role || 'user',
          company: user.company,
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        };
      }
    } catch (jwtError) {
      // Silently ignore JWT errors for optional auth
      logger.debug('Optional auth JWT error (ignored):', jwtError.message);
    }

    next();
  } catch (error) {
    logger.error('Optional authentication middleware error:', error);
    next(); // Continue without user data
  }
};

/**
 * Role-based authorization middleware
 * @param {string|string[]} roles - Required role(s)
 */
const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const userRole = req.user.role;
    const requiredRoles = Array.isArray(roles) ? roles : [roles];

    if (!requiredRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }

    next();
  };
};

/**
 * Rate limiting middleware for API endpoints
 */
const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message: message || 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: message || 'Too many requests from this IP, please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
  });
};

// Specific rate limiters
const authRateLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many authentication attempts, please try again later.'
);

const optimizationRateLimiter = createRateLimiter(
  60 * 1000, // 1 minute
  10, // 10 requests
  'Too many optimization requests, please slow down.'
);

const apiRateLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests
  'Too many API requests, please try again later.'
);

module.exports = {
  auth,
  optionalAuth,
  authorize,
  rateLimit: createRateLimiter,
  authRateLimiter,
  optimizationRateLimiter,
  apiRateLimiter
};
