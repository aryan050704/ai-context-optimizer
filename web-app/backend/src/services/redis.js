const redis = require('redis');
const logger = require('../utils/logger');

// Redis client
let redisClient = null;
let isConnected = false;

// Redis connection configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  db: process.env.REDIS_DB || 0,
  retry_strategy: (options) => {
    if (options.error && options.error.code === 'ECONNREFUSED') {
      logger.error('Redis server refused connection');
      return new Error('Redis server refused connection');
    }
    if (options.total_retry_time > 1000 * 60 * 60) {
      logger.error('Redis retry time exhausted');
      return new Error('Retry time exhausted');
    }
    if (options.attempt > 10) {
      logger.error('Redis max retry attempts reached');
      return undefined;
    }
    return Math.min(options.attempt * 100, 3000);
  }
};

// Connect to Redis
const connectRedis = async () => {
  try {
    if (isConnected && redisClient) {
      logger.info('Redis already connected');
      return redisClient;
    }

    redisClient = redis.createClient(redisConfig);

    // Handle connection events
    redisClient.on('connect', () => {
      logger.info('Redis client connected');
      isConnected = true;
    });

    redisClient.on('ready', () => {
      logger.info('Redis client ready');
    });

    redisClient.on('error', (err) => {
      logger.error('Redis client error:', err);
      isConnected = false;
    });

    redisClient.on('end', () => {
      logger.warn('Redis client disconnected');
      isConnected = false;
    });

    redisClient.on('reconnecting', () => {
      logger.info('Redis client reconnecting...');
    });

    // Connect to Redis
    await redisClient.connect();
    
    return redisClient;
  } catch (error) {
    logger.error('Redis connection failed:', error);
    throw error;
  }
};

// Close Redis connection
const closeRedis = async () => {
  try {
    if (redisClient && isConnected) {
      await redisClient.quit();
      isConnected = false;
      logger.info('Redis connection closed');
    }
  } catch (error) {
    logger.error('Error closing Redis connection:', error);
    throw error;
  }
};

// Cache operations
const setCache = async (key, value, ttl = 3600) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
    await redisClient.setEx(key, ttl, serializedValue);
    logger.debug(`Cache set: ${key}`);
  } catch (error) {
    logger.error('Error setting cache:', error);
    throw error;
  }
};

const getCache = async (key) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const value = await redisClient.get(key);
    if (value) {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    }
    return null;
  } catch (error) {
    logger.error('Error getting cache:', error);
    throw error;
  }
};

const deleteCache = async (key) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    await redisClient.del(key);
    logger.debug(`Cache deleted: ${key}`);
  } catch (error) {
    logger.error('Error deleting cache:', error);
    throw error;
  }
};

const clearCache = async (pattern = '*') => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.info(`Cache cleared: ${keys.length} keys`);
    }
  } catch (error) {
    logger.error('Error clearing cache:', error);
    throw error;
  }
};

// Session management
const setSession = async (sessionId, sessionData, ttl = 86400) => {
  try {
    const key = `session:${sessionId}`;
    await setCache(key, sessionData, ttl);
  } catch (error) {
    logger.error('Error setting session:', error);
    throw error;
  }
};

const getSession = async (sessionId) => {
  try {
    const key = `session:${sessionId}`;
    return await getCache(key);
  } catch (error) {
    logger.error('Error getting session:', error);
    throw error;
  }
};

const deleteSession = async (sessionId) => {
  try {
    const key = `session:${sessionId}`;
    await deleteCache(key);
  } catch (error) {
    logger.error('Error deleting session:', error);
    throw error;
  }
};

// Rate limiting
const incrementRateLimit = async (key, windowMs = 60000) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const current = await redisClient.incr(key);
    if (current === 1) {
      await redisClient.expire(key, Math.ceil(windowMs / 1000));
    }
    return current;
  } catch (error) {
    logger.error('Error incrementing rate limit:', error);
    throw error;
  }
};

const getRateLimit = async (key) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const current = await redisClient.get(key);
    return current ? parseInt(current) : 0;
  } catch (error) {
    logger.error('Error getting rate limit:', error);
    throw error;
  }
};

// Optimization queue
const addToOptimizationQueue = async (optimizationId, data) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    await redisClient.lPush('optimization:queue', JSON.stringify({
      id: optimizationId,
      data,
      timestamp: Date.now()
    }));
    logger.info(`Added to optimization queue: ${optimizationId}`);
  } catch (error) {
    logger.error('Error adding to optimization queue:', error);
    throw error;
  }
};

const getFromOptimizationQueue = async () => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const item = await redisClient.rPop('optimization:queue');
    return item ? JSON.parse(item) : null;
  } catch (error) {
    logger.error('Error getting from optimization queue:', error);
    throw error;
  }
};

const getOptimizationQueueLength = async () => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    return await redisClient.lLen('optimization:queue');
  } catch (error) {
    logger.error('Error getting optimization queue length:', error);
    throw error;
  }
};

// Real-time notifications
const publishNotification = async (channel, message) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    await redisClient.publish(channel, JSON.stringify(message));
    logger.debug(`Published notification to ${channel}`);
  } catch (error) {
    logger.error('Error publishing notification:', error);
    throw error;
  }
};

const subscribeToNotifications = async (channel, callback) => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const subscriber = redisClient.duplicate();
    await subscriber.connect();
    
    await subscriber.subscribe(channel, (message) => {
      try {
        const parsedMessage = JSON.parse(message);
        callback(parsedMessage);
      } catch (error) {
        logger.error('Error parsing notification message:', error);
      }
    });
    
    logger.info(`Subscribed to notifications: ${channel}`);
    return subscriber;
  } catch (error) {
    logger.error('Error subscribing to notifications:', error);
    throw error;
  }
};

// Analytics caching
const cacheAnalytics = async (userId, timeframe, data, ttl = 3600) => {
  try {
    const key = `analytics:${userId}:${timeframe}`;
    await setCache(key, data, ttl);
  } catch (error) {
    logger.error('Error caching analytics:', error);
    throw error;
  }
};

const getCachedAnalytics = async (userId, timeframe) => {
  try {
    const key = `analytics:${userId}:${timeframe}`;
    return await getCache(key);
  } catch (error) {
    logger.error('Error getting cached analytics:', error);
    throw error;
  }
};

// Health check
const checkRedisHealth = async () => {
  try {
    if (!isConnected || !redisClient) {
      return { status: 'disconnected', message: 'Redis not connected' };
    }
    
    await redisClient.ping();
    return { status: 'healthy', message: 'Redis is healthy' };
  } catch (error) {
    logger.error('Redis health check failed:', error);
    return { status: 'unhealthy', message: error.message };
  }
};

// Get Redis info
const getRedisInfo = async () => {
  try {
    if (!isConnected || !redisClient) {
      throw new Error('Redis not connected');
    }
    
    const info = await redisClient.info();
    return info;
  } catch (error) {
    logger.error('Error getting Redis info:', error);
    throw error;
  }
};

module.exports = {
  connectRedis,
  closeRedis,
  checkRedisHealth,
  // Cache operations
  setCache,
  getCache,
  deleteCache,
  clearCache,
  // Session management
  setSession,
  getSession,
  deleteSession,
  // Rate limiting
  incrementRateLimit,
  getRateLimit,
  // Optimization queue
  addToOptimizationQueue,
  getFromOptimizationQueue,
  getOptimizationQueueLength,
  // Real-time notifications
  publishNotification,
  subscribeToNotifications,
  // Analytics caching
  cacheAnalytics,
  getCachedAnalytics,
  // Info
  getRedisInfo,
  // Client access
  getClient: () => redisClient,
  isConnected: () => isConnected
};
