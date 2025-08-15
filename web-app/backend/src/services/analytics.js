const logger = require('../utils/logger');
const { findAnalyticsByUser, findOptimizationsByUser } = require('./database');
const { getCache, setCache } = require('./redis');
const fs = require('fs').promises;
const path = require('path');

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
 * Get cost analysis
 */
const getCostAnalysis = async (userId, options = {}) => {
  try {
    const { timeframe = '30d', currency = 'USD' } = options;
    
    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 30);

    // Get optimizations for the period
    const result = await findOptimizationsByUser(userId, { 
      limit: 1000, 
      startDate 
    });

    const optimizations = result.optimizations;

    // Calculate cost metrics
    const totalCostSavings = optimizations.reduce((sum, opt) => sum + opt.costSavings, 0);
    const averageCostSavings = optimizations.length > 0 ? totalCostSavings / optimizations.length : 0;
    
    const costByModel = {};
    optimizations.forEach(opt => {
      const model = opt.optimizationSettings?.model || 'unknown';
      costByModel[model] = (costByModel[model] || 0) + opt.costSavings;
    });

    const costByDay = {};
    optimizations.forEach(opt => {
      const day = opt.createdAt.toISOString().split('T')[0];
      costByDay[day] = (costByDay[day] || 0) + opt.costSavings;
    });

    const analysis = {
      totalCostSavings: Math.round(totalCostSavings * 100) / 100,
      averageCostSavings: Math.round(averageCostSavings * 100) / 100,
      totalOptimizations: optimizations.length,
      costByModel,
      costByDay,
      currency,
      timeframe
    };

    return analysis;
  } catch (error) {
    logger.error('Error getting cost analysis:', error);
    throw error;
  }
};

/**
 * Get token usage statistics
 */
const getTokenUsageStats = async (userId, options = {}) => {
  try {
    const { timeframe = '7d', model } = options;
    
    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 7);

    // Get optimizations for the period
    const result = await findOptimizationsByUser(userId, { 
      limit: 1000, 
      startDate 
    });

    let optimizations = result.optimizations;
    
    // Filter by model if specified
    if (model) {
      optimizations = optimizations.filter(opt => 
        opt.optimizationSettings?.model === model
      );
    }

    // Calculate token metrics
    const totalOriginalTokens = optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0);
    const totalOptimizedTokens = optimizations.reduce((sum, opt) => sum + opt.optimizedTokens, 0);
    const totalTokensSaved = totalOriginalTokens - totalOptimizedTokens;
    
    const averageOriginalTokens = optimizations.length > 0 ? totalOriginalTokens / optimizations.length : 0;
    const averageOptimizedTokens = optimizations.length > 0 ? totalOptimizedTokens / optimizations.length : 0;
    const averageTokensSaved = optimizations.length > 0 ? totalTokensSaved / optimizations.length : 0;

    const tokensByModel = {};
    optimizations.forEach(opt => {
      const model = opt.optimizationSettings?.model || 'unknown';
      if (!tokensByModel[model]) {
        tokensByModel[model] = {
          original: 0,
          optimized: 0,
          saved: 0,
          count: 0
        };
      }
      tokensByModel[model].original += opt.originalTokens;
      tokensByModel[model].optimized += opt.optimizedTokens;
      tokensByModel[model].saved += (opt.originalTokens - opt.optimizedTokens);
      tokensByModel[model].count += 1;
    });

    const stats = {
      totalOriginalTokens,
      totalOptimizedTokens,
      totalTokensSaved,
      averageOriginalTokens: Math.round(averageOriginalTokens),
      averageOptimizedTokens: Math.round(averageOptimizedTokens),
      averageTokensSaved: Math.round(averageTokensSaved),
      tokensByModel,
      totalOptimizations: optimizations.length,
      timeframe,
      model: model || 'all'
    };

    return stats;
  } catch (error) {
    logger.error('Error getting token usage stats:', error);
    throw error;
  }
};

/**
 * Generate custom analytics report
 */
const generateReport = async (userId, options = {}) => {
  try {
    const { startDate, endDate, metrics, format = 'json' } = options;
    
    // Get data for the specified period
    const result = await findOptimizationsByUser(userId, { 
      limit: 10000, 
      startDate,
      endDate 
    });

    const optimizations = result.optimizations;

    // Generate report data based on requested metrics
    const reportData = {
      period: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString()
      },
      summary: {
        totalOptimizations: optimizations.length,
        totalFiles: optimizations.length,
        totalTokensProcessed: optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0),
        totalTokensSaved: optimizations.reduce((sum, opt) => sum + (opt.originalTokens - opt.optimizedTokens), 0),
        totalCostSavings: optimizations.reduce((sum, opt) => sum + opt.costSavings, 0),
        averageReduction: optimizations.length > 0 
          ? optimizations.reduce((sum, opt) => sum + opt.reductionPercentage, 0) / optimizations.length
          : 0
      }
    };

    // Add specific metrics if requested
    if (metrics.includes('optimizations')) {
      reportData.optimizations = optimizations.map(opt => ({
        id: opt._id.toString(),
        fileName: opt.fileName,
        status: opt.status,
        originalTokens: opt.originalTokens,
        optimizedTokens: opt.optimizedTokens,
        reductionPercentage: opt.reductionPercentage,
        costSavings: opt.costSavings,
        processingTime: opt.processingTime,
        createdAt: opt.createdAt.toISOString()
      }));
    }

    if (metrics.includes('tokens')) {
      reportData.tokenAnalysis = {
        totalOriginalTokens: optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0),
        totalOptimizedTokens: optimizations.reduce((sum, opt) => sum + opt.optimizedTokens, 0),
        totalTokensSaved: optimizations.reduce((sum, opt) => sum + (opt.originalTokens - opt.optimizedTokens), 0),
        averageTokensPerFile: optimizations.length > 0 
          ? optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0) / optimizations.length
          : 0
      };
    }

    if (metrics.includes('cost')) {
      reportData.costAnalysis = {
        totalCostSavings: optimizations.reduce((sum, opt) => sum + opt.costSavings, 0),
        averageCostSavings: optimizations.length > 0 
          ? optimizations.reduce((sum, opt) => sum + opt.costSavings, 0) / optimizations.length
          : 0,
        costByModel: {}
      };

      optimizations.forEach(opt => {
        const model = opt.optimizationSettings?.model || 'unknown';
        reportData.costAnalysis.costByModel[model] = 
          (reportData.costAnalysis.costByModel[model] || 0) + opt.costSavings;
      });
    }

    if (metrics.includes('performance')) {
      reportData.performanceAnalysis = {
        totalProcessingTime: optimizations.reduce((sum, opt) => sum + (opt.processingTime || 0), 0),
        averageProcessingTime: optimizations.length > 0 
          ? optimizations.reduce((sum, opt) => sum + (opt.processingTime || 0), 0) / optimizations.length
          : 0,
        successRate: optimizations.length > 0 
          ? (optimizations.filter(opt => opt.status === 'completed').length / optimizations.length) * 100
          : 0
      };
    }

    // Format the report based on requested format
    switch (format) {
      case 'json':
        return reportData;
      case 'csv':
        return convertToCSV(reportData, metrics);
      case 'pdf':
        return await generatePDFReport(reportData, metrics);
      default:
        return reportData;
    }
  } catch (error) {
    logger.error('Error generating report:', error);
    throw error;
  }
};

/**
 * Get optimization trends
 */
const getOptimizationTrends = async (userId, options = {}) => {
  try {
    const { timeframe = '30d', metric = 'optimizations' } = options;
    
    // Calculate date range
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 30);

    // Get optimizations for the period
    const result = await findOptimizationsByUser(userId, { 
      limit: 1000, 
      startDate 
    });

    const optimizations = result.optimizations;

    // Group data by day
    const dailyData = {};
    optimizations.forEach(opt => {
      const day = opt.createdAt.toISOString().split('T')[0];
      if (!dailyData[day]) {
        dailyData[day] = {
          date: day,
          optimizations: 0,
          tokens: 0,
          cost: 0,
          reduction: 0
        };
      }
      dailyData[day].optimizations += 1;
      dailyData[day].tokens += opt.originalTokens;
      dailyData[day].cost += opt.costSavings;
      dailyData[day].reduction += opt.reductionPercentage;
    });

    // Calculate averages and convert to array
    const trends = Object.values(dailyData).map(day => ({
      date: day.date,
      optimizations: day.optimizations,
      tokens: day.tokens,
      cost: Math.round(day.cost * 100) / 100,
      reduction: day.optimizations > 0 ? day.reduction / day.optimizations : 0
    }));

    // Sort by date
    trends.sort((a, b) => new Date(a.date) - new Date(b.date));

    return {
      trends,
      metric,
      timeframe,
      totalDays: trends.length
    };
  } catch (error) {
    logger.error('Error getting optimization trends:', error);
    throw error;
  }
};

/**
 * Get comparison analytics between time periods
 */
const getComparisonAnalytics = async (userId, options = {}) => {
  try {
    const { period1, period2, duration } = options;
    
    // Calculate date ranges
    const period1End = new Date(period1);
    period1End.setDate(period1End.getDate() + duration);
    
    const period2End = new Date(period2);
    period2End.setDate(period2End.getDate() + duration);

    // Get data for both periods
    const [period1Data, period2Data] = await Promise.all([
      findOptimizationsByUser(userId, { limit: 1000, startDate: period1, endDate: period1End }),
      findOptimizationsByUser(userId, { limit: 1000, startDate: period2, endDate: period2End })
    ]);

    const period1Optimizations = period1Data.optimizations;
    const period2Optimizations = period2Data.optimizations;

    // Calculate metrics for both periods
    const period1Metrics = calculatePeriodMetrics(period1Optimizations);
    const period2Metrics = calculatePeriodMetrics(period2Optimizations);

    // Calculate changes
    const changes = {
      optimizations: calculateChange(period1Metrics.optimizations, period2Metrics.optimizations),
      tokens: calculateChange(period1Metrics.tokens, period2Metrics.tokens),
      cost: calculateChange(period1Metrics.cost, period2Metrics.cost),
      reduction: calculateChange(period1Metrics.reduction, period2Metrics.reduction)
    };

    return {
      period1: {
        startDate: period1.toISOString(),
        endDate: period1End.toISOString(),
        metrics: period1Metrics
      },
      period2: {
        startDate: period2.toISOString(),
        endDate: period2End.toISOString(),
        metrics: period2Metrics
      },
      changes,
      duration
    };
  } catch (error) {
    logger.error('Error getting comparison analytics:', error);
    throw error;
  }
};

/**
 * Export analytics data
 */
const exportAnalyticsData = async (userId, options = {}) => {
  try {
    const { type, format, startDate, endDate } = options;
    
    let data;
    
    switch (type) {
      case 'optimizations':
        const result = await findOptimizationsByUser(userId, { 
          limit: 10000, 
          startDate, 
          endDate 
        });
        data = result.optimizations.map(opt => ({
          id: opt._id.toString(),
          fileName: opt.fileName,
          status: opt.status,
          originalTokens: opt.originalTokens,
          optimizedTokens: opt.optimizedTokens,
          reductionPercentage: opt.reductionPercentage,
          costSavings: opt.costSavings,
          processingTime: opt.processingTime,
          createdAt: opt.createdAt.toISOString()
        }));
        break;
      case 'cost':
        data = await getCostAnalysis(userId, { timeframe: '30d' });
        break;
      case 'performance':
        data = await getPerformanceMetrics(userId, { timeframe: '7d' });
        break;
      case 'tokens':
        data = await getTokenUsageStats(userId, { timeframe: '7d' });
        break;
      default:
        throw new Error('Invalid export type');
    }

    // Format data based on requested format
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2);
      case 'csv':
        return convertToCSV(data);
      case 'xlsx':
        return await generateExcelFile(data, type);
      default:
        return JSON.stringify(data);
    }
  } catch (error) {
    logger.error('Error exporting analytics data:', error);
    throw error;
  }
};

// Helper functions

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
 * Calculate period metrics
 */
const calculatePeriodMetrics = (optimizations) => {
  return {
    optimizations: optimizations.length,
    tokens: optimizations.reduce((sum, opt) => sum + opt.originalTokens, 0),
    cost: optimizations.reduce((sum, opt) => sum + opt.costSavings, 0),
    reduction: optimizations.length > 0 
      ? optimizations.reduce((sum, opt) => sum + opt.reductionPercentage, 0) / optimizations.length
      : 0
  };
};

/**
 * Calculate change percentage
 */
const calculateChange = (oldValue, newValue) => {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return ((newValue - oldValue) / oldValue) * 100;
};

/**
 * Convert data to CSV
 */
const convertToCSV = (data, metrics = []) => {
  try {
    if (!Array.isArray(data)) {
      data = [data];
    }
    
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvRows = [headers.join(',')];
    
    data.forEach(row => {
      const values = headers.map(header => {
        const value = row[header];
        return typeof value === 'string' ? `"${value}"` : value;
      });
      csvRows.push(values.join(','));
    });
    
    return csvRows.join('\n');
  } catch (error) {
    logger.error('Error converting to CSV:', error);
    throw error;
  }
};

/**
 * Generate PDF report (placeholder)
 */
const generatePDFReport = async (data, metrics) => {
  // This would use a PDF library like puppeteer or jsPDF
  // For now, return a placeholder
  return {
    message: 'PDF generation not implemented yet',
    data
  };
};

/**
 * Generate Excel file (placeholder)
 */
const generateExcelFile = async (data, type) => {
  // This would use a library like exceljs
  // For now, return a placeholder
  return {
    message: 'Excel generation not implemented yet',
    data
  };
};

module.exports = {
  getOptimizationAnalytics,
  getPerformanceMetrics,
  getCostAnalysis,
  getTokenUsageStats,
  generateReport,
  getOptimizationTrends,
  getComparisonAnalytics,
  exportAnalyticsData
};
