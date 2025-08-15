const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

// Import services
const { getDashboardStats, getRecentOptimizations, getSystemStatus } = require('../services/dashboard');

/**
 * @route   GET /api/dashboard/stats
 * @desc    Get dashboard statistics
 * @access  Private
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await getDashboardStats(req.user.id);
    
    res.json({
      success: true,
      data: stats,
      message: 'Dashboard statistics retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/dashboard/recent-optimizations
 * @desc    Get recent optimizations
 * @access  Private
 */
router.get('/recent-optimizations', [
  body('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  body('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer')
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

    const { limit = 10, page = 1 } = req.query;
    const optimizations = await getRecentOptimizations(req.user.id, {
      limit: parseInt(limit),
      page: parseInt(page)
    });
    
    res.json({
      success: true,
      data: optimizations,
      message: 'Recent optimizations retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching recent optimizations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent optimizations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/dashboard/analytics
 * @desc    Get optimization analytics
 * @access  Private
 */
router.get('/analytics', [
  body('timeframe').optional().isIn(['1d', '7d', '30d', '90d']).withMessage('Invalid timeframe'),
  body('type').optional().isIn(['optimizations', 'tokens', 'cost']).withMessage('Invalid analytics type')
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

    const { timeframe = '7d', type = 'optimizations' } = req.query;
    const analytics = await getOptimizationAnalytics(req.user.id, { timeframe, type });
    
    res.json({
      success: true,
      data: analytics,
      message: 'Analytics data retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/dashboard/system-status
 * @desc    Get system status
 * @access  Private
 */
router.get('/system-status', async (req, res) => {
  try {
    const status = await getSystemStatus();
    
    res.json({
      success: true,
      data: status,
      message: 'System status retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching system status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/dashboard/performance
 * @desc    Get performance metrics
 * @access  Private
 */
router.get('/performance', async (req, res) => {
  try {
    const performance = await getPerformanceMetrics(req.user.id);
    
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

module.exports = router;
