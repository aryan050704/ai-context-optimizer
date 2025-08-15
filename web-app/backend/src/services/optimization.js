const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const tiktoken = require('tiktoken');
const logger = require('../utils/logger');
const { 
  createOptimization, 
  findOptimizationById, 
  updateOptimization,
  findOptimizationsByUser,
  findUserById
} = require('./database');
const { addToOptimizationQueue, getFromOptimizationQueue } = require('./redis');
const { emitOptimizationUpdate, emitOptimizationProgress, emitOptimizationComplete, emitOptimizationError } = require('./socket');

// Token counting encoder
const encoder = tiktoken.get_encoding('cl100k_base');

/**
 * Process file optimization
 */
const processOptimization = async (userId, files, settings = {}) => {
  try {
    const optimizationId = uuidv4();
    const startTime = Date.now();
    
    logger.info(`Starting optimization process for user ${userId}, files: ${files.length}`);

    // Create optimization record
    const optimization = await createOptimization({
      userId,
      fileName: files.map(f => f.originalname).join(', '),
      fileSize: files.reduce((sum, file) => sum + file.size, 0),
      originalTokens: 0, // Will be calculated
      optimizedTokens: 0, // Will be calculated
      reductionPercentage: 0, // Will be calculated
      costSavings: 0, // Will be calculated
      status: 'processing',
      optimizationSettings: {
        preserveSemantics: settings.preserveSemantics ?? true,
        aggressiveMode: settings.aggressiveMode ?? false,
        targetReduction: settings.targetReduction ?? 30,
        language: settings.language ?? 'auto',
        model: settings.model ?? 'gpt-4'
      }
    });

    // Add to processing queue
    await addToOptimizationQueue(optimizationId, {
      optimizationId: optimization._id,
      userId,
      files: files.map(file => ({
        originalname: file.originalname,
        path: file.path,
        size: file.size
      })),
      settings: optimization.optimizationSettings
    });

    // Start processing in background
    processOptimizationInBackground(optimizationId, optimization._id, userId, files, settings, io);

    const processingTime = Date.now() - startTime;

    logger.info(`Optimization queued successfully: ${optimizationId}, processing time: ${processingTime}ms`);

    return {
      optimizationId: optimization._id,
      status: 'processing',
      message: 'Optimization process started successfully',
      estimatedTime: '2-5 minutes'
    };
  } catch (error) {
    logger.error('Error processing optimization:', error);
    throw error;
  }
};

/**
 * Process optimization in background
 */
const processOptimizationInBackground = async (optimizationId, dbOptimizationId, userId, files, settings, io) => {
  try {
    logger.info(`Background processing started for optimization: ${optimizationId}`);

    const results = [];
    let totalOriginalTokens = 0;
    let totalOptimizedTokens = 0;
    let totalCostSavings = 0;

    // Process each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const progress = Math.round(((i + 1) / files.length) * 100);
      
      // Emit progress update
      if (io) {
        emitOptimizationProgress(io, optimizationId, progress, {
          currentFile: file.originalname,
          processedFiles: i + 1,
          totalFiles: files.length
        });
      }

      try {
        // Read file content
        const fileContent = await fs.readFile(file.path, 'utf-8');
        
        // Count original tokens
        const originalTokens = encoder.encode(fileContent).length;
        totalOriginalTokens += originalTokens;

        // Optimize content (simulated for now)
        const optimizedContent = await optimizeContent(fileContent, settings);
        const optimizedTokens = encoder.encode(optimizedContent).length;
        totalOptimizedTokens += optimizedTokens;

        // Calculate metrics
        const reductionPercentage = ((originalTokens - optimizedTokens) / originalTokens) * 100;
        const costSavings = calculateCostSavings(originalTokens, optimizedTokens);
        totalCostSavings += costSavings;

        // Save optimized file
        const optimizedFilePath = path.join('uploads', 'optimized', `${optimizationId}_${file.originalname}`);
        await fs.mkdir(path.dirname(optimizedFilePath), { recursive: true });
        await fs.writeFile(optimizedFilePath, optimizedContent);

        results.push({
          fileName: file.originalname,
          originalTokens,
          optimizedTokens,
          reductionPercentage,
          costSavings,
          optimizedFilePath
        });

        logger.info(`File processed: ${file.originalname}, reduction: ${reductionPercentage.toFixed(2)}%`);

        // Small delay to simulate processing
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (fileError) {
        logger.error(`Error processing file ${file.originalname}:`, fileError);
        results.push({
          fileName: file.originalname,
          error: fileError.message
        });
      }
    }

    // Calculate overall metrics
    const overallReductionPercentage = totalOriginalTokens > 0 
      ? ((totalOriginalTokens - totalOptimizedTokens) / totalOriginalTokens) * 100 
      : 0;

    // Update optimization record
    await updateOptimization(dbOptimizationId, {
      originalTokens: totalOriginalTokens,
      optimizedTokens: totalOptimizedTokens,
      reductionPercentage: overallReductionPercentage,
      costSavings: totalCostSavings,
      status: 'completed',
      processingTime: Date.now() - Date.now(), // Will be calculated properly
      optimizedContent: JSON.stringify(results)
    });

    // Emit completion
    if (io) {
      emitOptimizationComplete(io, optimizationId, {
        optimizationId: dbOptimizationId,
        totalFiles: files.length,
        totalOriginalTokens,
        totalOptimizedTokens,
        overallReductionPercentage,
        totalCostSavings,
        results
      });
    }

    logger.info(`Optimization completed: ${optimizationId}, reduction: ${overallReductionPercentage.toFixed(2)}%`);

  } catch (error) {
    logger.error(`Error in background processing for optimization ${optimizationId}:`, error);
    
    // Update optimization record with error
    await updateOptimization(dbOptimizationId, {
      status: 'failed',
      processingTime: Date.now() - Date.now()
    });

    // Emit error
    if (io) {
      emitOptimizationError(io, optimizationId, error);
    }
  }
};

/**
 * Optimize content using AI (simulated)
 */
const optimizeContent = async (content, settings) => {
  try {
    // This is a simulation - in real implementation, you would call AI APIs
    // For now, we'll do some basic text optimization
    
    let optimizedContent = content;

    if (settings.aggressiveMode) {
      // More aggressive optimization
      optimizedContent = optimizedContent
        .replace(/\s+/g, ' ') // Remove extra whitespace
        .replace(/\n\s*\n/g, '\n') // Remove empty lines
        .replace(/[^\w\s.,!?-]/g, '') // Remove special characters
        .trim();
    } else {
      // Conservative optimization
      optimizedContent = optimizedContent
        .replace(/\s+/g, ' ') // Remove extra whitespace
        .trim();
    }

    // Apply target reduction
    const targetReduction = settings.targetReduction || 30;
    const currentLength = optimizedContent.length;
    const targetLength = Math.floor(currentLength * (1 - targetReduction / 100));
    
    if (optimizedContent.length > targetLength) {
      optimizedContent = optimizedContent.substring(0, targetLength);
    }

    return optimizedContent;
  } catch (error) {
    logger.error('Error optimizing content:', error);
    throw error;
  }
};

/**
 * Calculate cost savings
 */
const calculateCostSavings = (originalTokens, optimizedTokens) => {
  // Simplified cost calculation
  // In real implementation, you would use actual API pricing
  const costPerToken = 0.0001; // Example rate
  const originalCost = originalTokens * costPerToken;
  const optimizedCost = optimizedTokens * costPerToken;
  return originalCost - optimizedCost;
};

/**
 * Get optimization status
 */
const getOptimizationStatus = async (userId, optimizationId) => {
  try {
    const optimization = await findOptimizationById(optimizationId);
    
    if (!optimization) {
      throw new Error('Optimization not found');
    }

    // Check if user owns this optimization
    if (optimization.userId.toString() !== userId) {
      throw new Error('Access denied');
    }

    return {
      id: optimization._id,
      status: optimization.status,
      fileName: optimization.fileName,
      originalTokens: optimization.originalTokens,
      optimizedTokens: optimization.optimizedTokens,
      reductionPercentage: optimization.reductionPercentage,
      costSavings: optimization.costSavings,
      processingTime: optimization.processingTime,
      createdAt: optimization.createdAt,
      updatedAt: optimization.updatedAt
    };
  } catch (error) {
    logger.error('Error getting optimization status:', error);
    throw error;
  }
};

/**
 * Cancel optimization
 */
const cancelOptimization = async (userId, optimizationId) => {
  try {
    const optimization = await findOptimizationById(optimizationId);
    
    if (!optimization) {
      throw new Error('Optimization not found');
    }

    // Check if user owns this optimization
    if (optimization.userId.toString() !== userId) {
      throw new Error('Access denied');
    }

    // Only allow cancellation if still processing
    if (optimization.status !== 'processing') {
      throw new Error('Cannot cancel completed or failed optimization');
    }

    // Update status
    await updateOptimization(optimizationId, {
      status: 'cancelled',
      processingTime: Date.now() - optimization.createdAt.getTime()
    });

    logger.info(`Optimization cancelled: ${optimizationId} by user: ${userId}`);

    return {
      id: optimization._id,
      status: 'cancelled',
      message: 'Optimization cancelled successfully'
    };
  } catch (error) {
    logger.error('Error cancelling optimization:', error);
    throw error;
  }
};

/**
 * Get optimization history
 */
const getOptimizationHistory = async (userId, options = {}) => {
  try {
    const { page = 1, limit = 20, status } = options;
    
    const result = await findOptimizationsByUser(userId, { page, limit, status });
    
    // Transform the data
    const optimizations = result.optimizations.map(opt => ({
      id: opt._id.toString(),
      fileName: opt.fileName,
      fileSize: opt.fileSize,
      originalTokens: opt.originalTokens,
      optimizedTokens: opt.optimizedTokens,
      reductionPercentage: opt.reductionPercentage,
      costSavings: opt.costSavings,
      status: opt.status,
      processingTime: opt.processingTime,
      createdAt: opt.createdAt.toISOString(),
      updatedAt: opt.updatedAt.toISOString()
    }));

    return {
      optimizations,
      pagination: result.pagination
    };
  } catch (error) {
    logger.error('Error getting optimization history:', error);
    throw error;
  }
};

/**
 * Download optimized file
 */
const downloadOptimizedFile = async (userId, fileId) => {
  try {
    // This would typically involve finding the file path from the database
    // For now, we'll return a mock path
    const filePath = path.join('uploads', 'optimized', `${fileId}.txt`);
    
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      throw new Error('File not found');
    }

    return filePath;
  } catch (error) {
    logger.error('Error downloading optimized file:', error);
    throw error;
  }
};

/**
 * Get optimization settings
 */
const getOptimizationSettings = async (userId) => {
  try {
    const user = await findUserById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    return {
      preserveSemantics: user.settings?.optimizationPreferences?.preserveSemantics ?? true,
      aggressiveMode: user.settings?.optimizationPreferences?.aggressiveMode ?? false,
      targetReduction: user.settings?.optimizationPreferences?.targetReduction ?? 30,
      language: user.settings?.optimizationPreferences?.language ?? 'auto',
      model: user.settings?.optimizationPreferences?.model ?? 'gpt-4',
      availableModels: ['gpt-4', 'gpt-3.5-turbo', 'claude-3', 'claude-2'],
      availableLanguages: ['auto', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'zh', 'ja', 'ko']
    };
  } catch (error) {
    logger.error('Error getting optimization settings:', error);
    throw error;
  }
};

/**
 * Update optimization settings
 */
const updateOptimizationSettings = async (userId, settings) => {
  try {
    const user = await findUserById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    // Update user settings
    const updatedUser = await updateUser(userId, {
      'settings.optimizationPreferences': {
        preserveSemantics: settings.preserveSemantics ?? user.settings?.optimizationPreferences?.preserveSemantics ?? true,
        aggressiveMode: settings.aggressiveMode ?? user.settings?.optimizationPreferences?.aggressiveMode ?? false,
        targetReduction: settings.targetReduction ?? user.settings?.optimizationPreferences?.targetReduction ?? 30,
        language: settings.language ?? user.settings?.optimizationPreferences?.language ?? 'auto',
        model: settings.model ?? user.settings?.optimizationPreferences?.model ?? 'gpt-4'
      }
    });

    logger.info(`Optimization settings updated for user: ${userId}`);

    return {
      preserveSemantics: updatedUser.settings.optimizationPreferences.preserveSemantics,
      aggressiveMode: updatedUser.settings.optimizationPreferences.aggressiveMode,
      targetReduction: updatedUser.settings.optimizationPreferences.targetReduction,
      language: updatedUser.settings.optimizationPreferences.language,
      model: updatedUser.settings.optimizationPreferences.model
    };
  } catch (error) {
    logger.error('Error updating optimization settings:', error);
    throw error;
  }
};

module.exports = {
  processOptimization,
  getOptimizationStatus,
  cancelOptimization,
  getOptimizationHistory,
  downloadOptimizedFile,
  getOptimizationSettings,
  updateOptimizationSettings
};
