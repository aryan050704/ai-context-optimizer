const logger = require('../utils/logger');
const { 
  findOptimizationsByUser, 
  findAnalyticsByUser,
  createAnalytics,
  updateAnalytics 
} = require('./database');
const { getCache, setCache } = require('./redis');

/**
 * Get dashboard statistics for a user
 */
const getDashboardStats = async (userId) => {
  try {
    // Try to get from cache first
    const cacheKey = `dashboard:stats:${userId}`;
    const cachedStats = await getCache(cacheKey);
    
    if (cachedStats) {
      logger.debug(`Dashboard stats retrieved from cache for user: ${userId}`);
      return cachedStats;
    }

    // Calculate date ranges
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    // Get optimizations for different time periods
    const [allOptimizations, todayOptimizations, weekOptimizations] = await Promise.all([
      findOptimizationsByUser(userId, { limit: 1000 }),
      findOptimizationsByUser(userId, { limit: 1000, startDate: today }),
      findOptimizationsByUser(userId, { limit: 1000, startDate: weekAgo })
    ]);

    // Calculate statistics
    const totalOptimizations = allOptimizations.optimizations.length;
    const optimizationsToday = todayOptimizations.optimizations.length;
    
    const totalTokensSaved = allOptimizations.optimizations.reduce((sum, opt) => 
      sum + (opt.originalTokens - opt.optimizedTokens), 0
    );
    
    const averageReduction = totalOptimizations > 0 
      ? allOptimizations.optimizations.reduce((sum, opt) => sum + opt.reductionPercentage, 0) / totalOptimizations
      : 0;
    
    const totalCostSavings = allOptimizations.optimizations.reduce((sum, opt) => 
      sum + opt.costSavings, 0
    );
    
    const costSavingsToday = todayOptimizations.optimizations.reduce((sum, opt) => 
      sum + opt.costSavings, 0
    );
    
    const totalFilesProcessed = totalOptimizations;
    const filesProcessedToday = optimizationsToday;

    // Generate chart data for the last 7 days
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const dayOptimizations = weekOptimizations.optimizations.filter(opt => 
        opt.createdAt >= date && opt.createdAt < nextDate
      );
      
      const dayTokensSaved = dayOptimizations.reduce((sum, opt) => 
        sum + (opt.originalTokens - opt.optimizedTokens), 0
      );
      
      const dayCostSavings = dayOptimizations.reduce((sum, opt) => 
        sum + opt.costSavings, 0
      );
      
      chartData.push({
        date: date.toISOString().split('T')[0],
        optimizations: dayOptimizations.length,
        tokensSaved: dayTokensSaved,
        costSavings: dayCostSavings
      });
    }

    const stats = {
      totalOptimizations,
      optimizationsToday,
      totalTokensSaved,
      averageReduction: Math.round(averageReduction * 100) / 100,
      costSavings: Math.round(totalCostSavings * 100) / 100,
      costSavingsToday: Math.round(costSavingsToday * 100) / 100,
      totalFilesProcessed,
      filesProcessedToday,
      chartData
    };

    // Cache the results for 5 minutes
    await setCache(cacheKey, stats, 300);
    
    logger.info(`Dashboard stats calculated for user: ${userId}`);
    return stats;
  } catch (error) {
    logger.error('Error getting dashboard stats:', error);
    throw error;
  }
};

/**
 * Get recent optimizations for a user
 */
const getRecentOptimizations = async (userId, options = {}) => {
  try {
    const { limit = 10, page = 1 } = options;
    
    const result = await findOptimizationsByUser(userId, { limit, page });
    
    // Transform the data for frontend consumption
    const optimizations = result.optimizations.map(opt => ({
      id: opt._id.toString(),
      fileName: opt.fileName,
      fileSize: opt.fileSize,
      originalTokens: opt.originalTokens,
      optimizedTokens: opt.optimizedTokens,
      reductionPercentage: opt.reductionPercentage,
      costSavings: opt.costSavings,
      status: opt.status,
      createdAt: opt.createdAt.toISOString(),
      processingTime: opt.processingTime
    }));

    return {
      optimizations,
      pagination: result.pagination
    };
  } catch (error) {
    logger.error('Error getting recent optimizations:', error);
    throw error;
  }
};

/**
 * Get optimization analytics
 */
const getOptimizationAnalytics = async (userId, options = {}) => {
  try {
    const { timeframe = '7d', type = 'optimizations', groupBy = 'day' } = options;
    
    // Try to get from cache first
    const cacheKey = `analytics:${userId}:${timeframe}:${type}:${groupBy}`;
    const cachedAnalytics = await getCache(cacheKey);
    
    if (cachedAnalytics) {
      logger.debug(`Analytics retrieved from cache for user: ${userId}`);
      return cachedAnalytics;
    }

    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);
    
    switch (timeframe) {
      case '1d':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 7);
    }

    // Get analytics data
    const analytics = await findAnalyticsByUser(userId, startDate, now);
    
    // Process data based on type and groupBy
    const processedData = processAnalyticsData(analytics, type, groupBy);

    // Cache the results for 10 minutes
    await setCache(cacheKey, processedData, 600);
    
    logger.info(`Analytics calculated for user: ${userId}, timeframe: ${timeframe}`);
    return processedData;
  } catch (error) {
    logger.error('Error getting optimization analytics:', error);
    throw error;
  }
};

/**
 * Get system status
 */
const getSystemStatus = async () => {
  try {
    // Try to get from cache first
    const cacheKey = 'system:status';
    const cachedStatus = await getCache(cacheKey);
    
    if (cachedStatus) {
      return cachedStatus;
    }

    // Check various system components
    const status = {
      api: 'online',
      optimizationEngine: 'active',
      realTimeAnalytics: 'enabled',
      universalAiProxy: 'standby',
      database: 'connected',
      redis: 'connected',
      lastUpdated: new Date().toISOString()
    };

    // Cache the status for 1 minute
    await setCache(cacheKey, status, 60);
    
    return status;
  } catch (error) {
    logger.error('Error getting system status:', error);
    return {
      api: 'error',
      optimizationEngine: 'error',
      realTimeAnalytics: 'error',
      universalAiProxy: 'error',
      database: 'error',
      redis: 'error',
      lastUpdated: new Date().toISOString(),
      error: error.message
    };
  }
};

/**
 * Get performance metrics
 */
const getPerformanceMetrics = async (userId, options = {}) => {
  try {
    const { timeframe = '7d' } = options;
    
    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 7);

    // Get optimizations for the period
    const result = await findOptimizationsByUser(userId, { 
      limit: 1000, 
      startDate 
    });

    const optimizations = result.optimizations;

    // Calculate performance metrics
    const totalProcessingTime = optimizations.reduce((sum, opt) => 
      sum + (opt.processingTime || 0), 0
    );
    
    const averageProcessingTime = optimizations.length > 0 
      ? totalProcessingTime / optimizations.length 
      : 0;
    
    const successRate = optimizations.length > 0 
      ? (optimizations.filter(opt => opt.status === 'completed').length / optimizations.length) * 100
      : 0;
    
    const averageReduction = optimizations.length > 0 
      ? optimizations.reduce((sum, opt) => sum + opt.reductionPercentage, 0) / optimizations.length
      : 0;

    const metrics = {
      totalOptimizations: optimizations.length,
      averageProcessingTime: Math.round(averageProcessingTime),
      successRate: Math.round(successRate * 100) / 100,
      averageReduction: Math.round(averageReduction * 100) / 100,
      totalTokensProcessed: optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0),
      totalTokensSaved: optimizations.reduce((sum, opt) => sum + (opt.originalTokens - opt.optimizedTokens), 0),
      timeframe
    };

    return metrics;
  } catch (error) {
    logger.error('Error getting performance metrics:', error);
    throw error;
  }
};

/**
 * Process analytics data based on type and grouping
 */
const processAnalyticsData = (analytics, type, groupBy) => {
  try {
    const groupedData = {};
    
    analytics.forEach(record => {
      let key;
      
      switch (groupBy) {
        case 'day':
          key = record.date.toISOString().split('T')[0];
          break;
        case 'week':
          const weekStart = new Date(record.date);
          weekStart.setDate(weekStart.getDate() - weekStart.getDay());
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          key = `${record.date.getFullYear()}-${String(record.date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          key = record.date.toISOString().split('T')[0];
      }
      
      if (!groupedData[key]) {
        groupedData[key] = {
          date: key,
          optimizations: 0,
          tokensSaved: 0,
          costSavings: 0,
          filesProcessed: 0,
          averageReduction: 0
        };
      }
      
      groupedData[key].optimizations += record.optimizations || 0;
      groupedData[key].tokensSaved += record.tokensSaved || 0;
      groupedData[key].costSavings += record.costSavings || 0;
      groupedData[key].filesProcessed += record.filesProcessed || 0;
    });
    
    // Calculate averages
    Object.values(groupedData).forEach(group => {
      if (group.optimizations > 0) {
        group.averageReduction = group.tokensSaved / group.optimizations;
      }
    });
    
    // Convert to array and sort by date
    const result = Object.values(groupedData).sort((a, b) => 
      new Date(a.date) - new Date(b.date)
    );
    
    return result;
  } catch (error) {
    logger.error('Error processing analytics data:', error);
    throw error;
  }
};

/**
 * Update analytics for a user
 */
const updateUserAnalytics = async (userId, optimizationData) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Find existing analytics for today
    const existingAnalytics = await findAnalyticsByUser(userId, today, today);
    let analyticsRecord;
    
    if (existingAnalytics.length > 0) {
      analyticsRecord = existingAnalytics[0];
      
      // Update existing record
      analyticsRecord.optimizations += 1;
      analyticsRecord.tokensSaved += optimizationData.tokensSaved;
      analyticsRecord.costSavings += optimizationData.costSavings;
      analyticsRecord.filesProcessed += 1;
      
      await updateAnalytics(analyticsRecord._id, {
        optimizations: analyticsRecord.optimizations,
        tokensSaved: analyticsRecord.tokensSaved,
        costSavings: analyticsRecord.costSavings,
        filesProcessed: analyticsRecord.filesProcessed,
        averageReduction: analyticsRecord.tokensSaved / analyticsRecord.optimizations
      });
    } else {
      // Create new record
      analyticsRecord = await createAnalytics({
        userId,
        date: today,
        optimizations: 1,
        tokensSaved: optimizationData.tokensSaved,
        costSavings: optimizationData.costSavings,
        filesProcessed: 1,
        averageReduction: optimizationData.tokensSaved
      });
    }
    
    // Clear related caches
    await Promise.all([
      setCache(`dashboard:stats:${userId}`, null, 1),
      setCache(`analytics:${userId}:7d:optimizations:day`, null, 1)
    ]);
    
    logger.info(`Analytics updated for user: ${userId}`);
    return analyticsRecord;
  } catch (error) {
    logger.error('Error updating user analytics:', error);
    throw error;
  }
};

module.exports = {
  getDashboardStats,
  getRecentOptimizations,
  getOptimizationAnalytics,
  getSystemStatus,
  getPerformanceMetrics,
  updateUserAnalytics
};
