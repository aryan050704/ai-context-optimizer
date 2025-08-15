const express = require('express');
const router = express.Router();
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const logger = require('../utils/logger');

// Import services
const { 
  processOptimization, 
  getOptimizationStatus, 
  cancelOptimization,
  getOptimizationHistory,
  downloadOptimizedFile,
  getOptimizationSettings,
  updateOptimizationSettings
} = require('../services/optimization');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Max 10 files
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    const allowedTypes = [
      'text/plain',
      'text/markdown',
      'application/json',
      'text/javascript',
      'text/typescript',
      'text/css',
      'text/html',
      'application/xml',
      'text/xml',
      'text/csv',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ];
    
    if (allowedTypes.includes(file.mimetype) || 
        file.originalname.endsWith('.md') || 
        file.originalname.endsWith('.txt')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Supported: .txt, .md, .json, .js, .ts, .css, .html, .xml, .csv, .pdf, .doc, .docx'));
    }
  }
});

/**
 * @route   POST /api/optimization/process
 * @desc    Process file optimization
 * @access  Private
 */
router.post('/process', 
  upload.array('files', 10),
  [
    body('settings.preserveSemantics').optional().isBoolean(),
    body('settings.aggressiveMode').optional().isBoolean(),
    body('settings.targetReduction').optional().isFloat({ min: 0, max: 100 }),
    body('settings.language').optional().isString(),
    body('settings.model').optional().isString()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: errors.array()
        });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No files uploaded'
        });
      }

      const settings = req.body.settings ? JSON.parse(req.body.settings) : {};
      const result = await processOptimization(req.user.id, req.files, settings);
      
      res.json({
        success: true,
        data: result,
        message: 'Optimization process started successfully'
      });
    } catch (error) {
      logger.error('Error processing optimization:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process optimization',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
);

/**
 * @route   GET /api/optimization/status/:id
 * @desc    Get optimization status
 * @access  Private
 */
router.get('/status/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const status = await getOptimizationStatus(req.user.id, id);
    
    res.json({
      success: true,
      data: status,
      message: 'Optimization status retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching optimization status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch optimization status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   POST /api/optimization/cancel/:id
 * @desc    Cancel optimization
 * @access  Private
 */
router.post('/cancel/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await cancelOptimization(req.user.id, id);
    
    res.json({
      success: true,
      data: result,
      message: 'Optimization cancelled successfully'
    });
  } catch (error) {
    logger.error('Error cancelling optimization:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel optimization',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/optimization/history
 * @desc    Get optimization history
 * @access  Private
 */
router.get('/history', [
  body('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  body('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  body('status').optional().isIn(['completed', 'processing', 'failed', 'cancelled']).withMessage('Invalid status')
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

    const { page = 1, limit = 20, status } = req.query;
    const history = await getOptimizationHistory(req.user.id, {
      page: parseInt(page),
      limit: parseInt(limit),
      status
    });
    
    res.json({
      success: true,
      data: history,
      message: 'Optimization history retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching optimization history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch optimization history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/optimization/download/:fileId
 * @desc    Download optimized file
 * @access  Private
 */
router.get('/download/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    const filePath = await downloadOptimizedFile(req.user.id, fileId);
    
    res.download(filePath, (err) => {
      if (err) {
        logger.error('Error downloading file:', err);
        res.status(500).json({
          success: false,
          message: 'Failed to download file'
        });
      }
    });
  } catch (error) {
    logger.error('Error downloading optimized file:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download optimized file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   GET /api/optimization/settings
 * @desc    Get optimization settings
 * @access  Private
 */
router.get('/settings', async (req, res) => {
  try {
    const settings = await getOptimizationSettings(req.user.id);
    
    res.json({
      success: true,
      data: settings,
      message: 'Optimization settings retrieved successfully'
    });
  } catch (error) {
    logger.error('Error fetching optimization settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch optimization settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

/**
 * @route   PUT /api/optimization/settings
 * @desc    Update optimization settings
 * @access  Private
 */
router.put('/settings', [
  body('preserveSemantics').optional().isBoolean(),
  body('aggressiveMode').optional().isBoolean(),
  body('targetReduction').optional().isFloat({ min: 0, max: 100 }),
  body('language').optional().isString(),
  body('model').optional().isString()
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

    const settings = await updateOptimizationSettings(req.user.id, req.body);
    
    res.json({
      success: true,
      data: settings,
      message: 'Optimization settings updated successfully'
    });
  } catch (error) {
    logger.error('Error updating optimization settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update optimization settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Error handling for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum is 10 files'
      });
    }
  }
  
  if (error.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next(error);
});

module.exports = router;
