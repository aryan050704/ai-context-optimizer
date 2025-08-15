const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

// Import services
const { 
  getOptimizationAnalytics, 
  getPerformanceMetrics,
  getCostAnalysis,
  getTokenUsageStats,
  generateReport
} = require('../services/analytics');

/**
 * @route   GET /api/analytics/optimization
 * @desc    Get optimization analytics
 * @access  Private
 */
router.get('/optimization', [
  body('timeframe').optional().isIn(['1d', '7d', '30d', '90d', '1y']).withMessage('Invalid timeframe'),
  body('type').optional().isIn(['optimizations', 'tokens', 'cost', 'files']).withMessage('Invalid analytics type'),
  body('groupBy').optional().isIn(['day', 'week', 'month']).withMessage('Invalid groupBy value')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { timeframe = '7d', type = 'optimizations', groupBy = 'day' } = req.query;
    const analytics = await getOptimizationAnalytics(req.user.id, { timeframe, type, groupBy });
    
    res.json({
      success: true,
      data: analytics,
      message: 'Optimization analytics retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching optimization analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch optimization analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/performance
 * @desc    Get performance metrics
 * @access  Private
 */
router.get('/performance', async (req, res) => {
  try {
    const { timeframe = '7d' } = req.query;
    const performance = await getPerformanceMetrics(req.user.id, { timeframe });
    
    res.json({
      success: true,
      data: performance,
      message: 'Performance metrics retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching performance metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch performance metrics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/cost
 * @desc    Get cost analysis
 * @access  Private
 */
router.get('/cost', [
  body('timeframe').optional().isIn(['1d', '7d', '30d', '90d', '1y']).withMessage('Invalid timeframe'),
  body('currency').optional().isIn(['USD', 'EUR', 'GBP']).withMessage('Invalid currency')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { timeframe = '30d', currency = 'USD' } = req.query;
    const costAnalysis = await getCostAnalysis(req.user.id, { timeframe, currency });
    
    res.json({
      success: true,
      data: costAnalysis,
      message: 'Cost analysis retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching cost analysis:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cost analysis',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/tokens
 * @desc    Get token usage statistics
 * @access  Private
 */
router.get('/tokens', [
  body('timeframe').optional().isIn(['1d', '7d', '30d', '90d', '1y']).withMessage('Invalid timeframe'),
  body('model').optional().isString().withMessage('Invalid model parameter')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { timeframe = '7d', model } = req.query;
    const tokenStats = await getTokenUsageStats(req.user.id, { timeframe, model });
    
    res.json({
      success: true,
      data: tokenStats,
      message: 'Token usage statistics retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching token usage stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch token usage statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/analytics/report
 * @desc    Generate custom analytics report
 * @access  Private
 */
router.post('/report', [
  body('startDate').isISO8601().withMessage('Start date must be a valid ISO date'),
  body('endDate').isISO8601().withMessage('End date must be a valid ISO date'),
  body('metrics').isArray().withMessage('Metrics must be an array'),
  body('metrics.*').isIn(['optimizations', 'tokens', 'cost', 'performance', 'files']).withMessage('Invalid metric'),
  body('format').optional().isIn(['json', 'csv', 'pdf']).withMessage('Invalid format')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { startDate, endDate, metrics, format = 'json' } = req.body;
    const report = await generateReport(req.user.id, {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      metrics,
      format
    });
    
    res.json({
      success: true,
      data: report,
      message: 'Report generated successfully'
    });
  } catch (error) {
    logger.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate report',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/trends
 * @desc    Get optimization trends
 * @access  Private
 */
router.get('/trends', [
  body('timeframe').optional().isIn(['7d', '30d', '90d', '1y']).withMessage('Invalid timeframe'),
  body('metric').optional().isIn(['optimizations', 'tokens', 'cost', 'reduction']).withMessage('Invalid metric')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { timeframe = '30d', metric = 'optimizations' } = req.query;
    const trends = await getOptimizationTrends(req.user.id, { timeframe, metric });
    
    res.json({
      success: true,
      data: trends,
      message: 'Optimization trends retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching optimization trends:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch optimization trends',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/comparison
 * @desc    Get comparison analytics between time periods
 * @access  Private
 */
router.get('/comparison', [
  body('period1').isISO8601().withMessage('Period 1 start date must be a valid ISO date'),
  body('period2').isISO8601().withMessage('Period 2 start date must be a valid ISO date'),
  body('duration').isInt({ min: 1, max: 90 }).withMessage('Duration must be between 1 and 90 days')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { period1, period2, duration } = req.query;
    const comparison = await getComparisonAnalytics(req.user.id, {
      period1: new Date(period1),
      period2: new Date(period2),
      duration: parseInt(duration)
    });
    
    res.json({
      success: true,
      data: comparison,
      message: 'Comparison analytics retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching comparison analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comparison analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/analytics/export
 * @desc    Export analytics data
 * @access  Private
 */
router.get('/export', [
  body('type').isIn(['optimizations', 'cost', 'performance', 'tokens']).withMessage('Invalid export type'),
  body('format').isIn(['csv', 'json', 'xlsx']).withMessage('Invalid export format'),
  body('startDate').optional().isISO8601().withMessage('Start date must be a valid ISO date'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid ISO date')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }

    const { type, format, startDate, endDate } = req.query;
    const exportData = await exportAnalyticsData(req.user.id, {
      type,
      format,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined
    });
    
    // Set appropriate headers for file download
    const filename = `${type}_analytics_${new Date().toISOString().split('T')[0]}.${format}`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
    } else if (format === 'xlsx') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } else {
      res.setHeader('Content-Type', 'application/json');
    }
    
    res.send(exportData);
  } catch (error) {
    logger.error('Error exporting analytics data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export analytics data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;
