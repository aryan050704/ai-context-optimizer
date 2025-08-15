const mongoose = require('mongoose');
const logger = require('../utils/logger');

// User Schema
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'premium'],
    default: 'user'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  settings: {
    optimizationPreferences: {
      preserveSemantics: { type: Boolean, default: true },
      aggressiveMode: { type: Boolean, default: false },
      targetReduction: { type: Number, default: 30, min: 0, max: 100 },
      language: { type: String, default: 'auto' },
      model: { type: String, default: 'gpt-4' }
    },
    notifications: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: false }
    }
  }
}, {
  timestamps: true
});

// Optimization Schema
const optimizationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  originalTokens: {
    type: Number,
    required: true
  },
  optimizedTokens: {
    type: Number,
    required: true
  },
  reductionPercentage: {
    type: Number,
    required: true
  },
  costSavings: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed', 'cancelled'],
    default: 'processing'
  },
  processingTime: {
    type: Number
  },
  originalContent: {
    type: String
  },
  optimizedContent: {
    type: String
  },
  optimizationSettings: {
    preserveSemantics: { type: Boolean, default: true },
    aggressiveMode: { type: Boolean, default: false },
    targetReduction: { type: Number, default: 30 },
    language: { type: String, default: 'auto' },
    model: { type: String, default: 'gpt-4' }
  },
  filePath: {
    type: String
  },
  optimizedFilePath: {
    type: String
  }
}, {
  timestamps: true
});

// Analytics Schema
const analyticsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  optimizations: {
    type: Number,
    default: 0
  },
  tokensSaved: {
    type: Number,
    default: 0
  },
  costSavings: {
    type: Number,
    default: 0
  },
  filesProcessed: {
    type: Number,
    default: 0
  },
  averageReduction: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Create indexes
userSchema.index({ email: 1 });
optimizationSchema.index({ userId: 1, createdAt: -1 });
optimizationSchema.index({ status: 1 });
analyticsSchema.index({ userId: 1, date: 1 });

// Create models
const User = mongoose.model('User', userSchema);
const Optimization = mongoose.model('Optimization', optimizationSchema);
const Analytics = mongoose.model('Analytics', analyticsSchema);

// Database connection
let isConnected = false;

const connectDatabase = async () => {
  try {
    if (isConnected) {
      logger.info('Database already connected');
      return;
    }

    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-context-optimizer';
    
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    logger.info('MongoDB connected successfully');

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
      isConnected = false;
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
      isConnected = false;
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected');
      isConnected = true;
    });

  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
};

// User operations
const createUser = async (userData) => {
  try {
    const user = new User(userData);
    await user.save();
    return user;
  } catch (error) {
    logger.error('Error creating user:', error);
    throw error;
  }
};

const findUserByEmail = async (email) => {
  try {
    return await User.findOne({ email: email.toLowerCase() });
  } catch (error) {
    logger.error('Error finding user by email:', error);
    throw error;
  }
};

const findUserById = async (id) => {
  try {
    return await User.findById(id);
  } catch (error) {
    logger.error('Error finding user by ID:', error);
    throw error;
  }
};

const updateUser = async (id, updateData) => {
  try {
    return await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  } catch (error) {
    logger.error('Error updating user:', error);
    throw error;
  }
};

const deleteUser = async (id) => {
  try {
    return await User.findByIdAndDelete(id);
  } catch (error) {
    logger.error('Error deleting user:', error);
    throw error;
  }
};

// Optimization operations
const createOptimization = async (optimizationData) => {
  try {
    const optimization = new Optimization(optimizationData);
    await optimization.save();
    return optimization;
  } catch (error) {
    logger.error('Error creating optimization:', error);
    throw error;
  }
};

const findOptimizationById = async (id) => {
  try {
    return await Optimization.findById(id);
  } catch (error) {
    logger.error('Error finding optimization by ID:', error);
    throw error;
  }
};

const findOptimizationsByUser = async (userId, options = {}) => {
  try {
    const { page = 1, limit = 20, status } = options;
    const skip = (page - 1) * limit;
    
    const query = { userId };
    if (status) query.status = status;
    
    const optimizations = await Optimization.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Optimization.countDocuments(query);
    
    return {
      optimizations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  } catch (error) {
    logger.error('Error finding optimizations by user:', error);
    throw error;
  }
};

const updateOptimization = async (id, updateData) => {
  try {
    return await Optimization.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  } catch (error) {
    logger.error('Error updating optimization:', error);
    throw error;
  }
};

const deleteOptimization = async (id) => {
  try {
    return await Optimization.findByIdAndDelete(id);
  } catch (error) {
    logger.error('Error deleting optimization:', error);
    throw error;
  }
};

// Analytics operations
const createAnalytics = async (analyticsData) => {
  try {
    const analytics = new Analytics(analyticsData);
    await analytics.save();
    return analytics;
  } catch (error) {
    logger.error('Error creating analytics:', error);
    throw error;
  }
};

const findAnalyticsByUser = async (userId, startDate, endDate) => {
  try {
    return await Analytics.find({
      userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }).sort({ date: 1 });
  } catch (error) {
    logger.error('Error finding analytics by user:', error);
    throw error;
  }
};

const updateAnalytics = async (id, updateData) => {
  try {
    return await Analytics.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });
  } catch (error) {
    logger.error('Error updating analytics:', error);
    throw error;
  }
};

// Database health check
const checkDatabaseHealth = async () => {
  try {
    if (!isConnected) {
      return { status: 'disconnected', message: 'Database not connected' };
    }
    
    await mongoose.connection.db.admin().ping();
    return { status: 'healthy', message: 'Database is healthy' };
  } catch (error) {
    logger.error('Database health check failed:', error);
    return { status: 'unhealthy', message: error.message };
  }
};

// Close database connection
const closeDatabase = async () => {
  try {
    if (isConnected) {
      await mongoose.connection.close();
      isConnected = false;
      logger.info('Database connection closed');
    }
  } catch (error) {
    logger.error('Error closing database connection:', error);
    throw error;
  }
};

module.exports = {
  connectDatabase,
  closeDatabase,
  checkDatabaseHealth,
  // User operations
  createUser,
  findUserByEmail,
  findUserById,
  updateUser,
  deleteUser,
  // Optimization operations
  createOptimization,
  findOptimizationById,
  findOptimizationsByUser,
  updateOptimization,
  deleteOptimization,
  // Analytics operations
  createAnalytics,
  findAnalyticsByUser,
  updateAnalytics,
  // Models
  User,
  Optimization,
  Analytics
};
