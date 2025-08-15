const logger = require('../utils/logger');
const { publishNotification } = require('./redis');

/**
 * Setup Socket.IO handlers
 */
const setupSocketHandlers = (io) => {
  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization;
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      // Verify token (you can use the same JWT verification logic here)
      // For now, we'll just pass through
      socket.userId = 'demo-user'; // In real implementation, extract from JWT
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Connection handler
  io.on('connection', (socket) => {
    const userId = socket.userId;
    logger.info(`Socket connected: ${socket.id} (User: ${userId})`);

    // Join user's room for private messages
    socket.join(`user:${userId}`);

    // Send initial connection status
    socket.emit('connected', {
      socketId: socket.id,
      userId: userId,
      timestamp: new Date().toISOString()
    });

    // Handle optimization status updates
    socket.on('subscribe_optimization', (optimizationId) => {
      socket.join(`optimization:${optimizationId}`);
      logger.info(`User ${userId} subscribed to optimization ${optimizationId}`);
      
      socket.emit('optimization_subscribed', {
        optimizationId,
        message: 'Subscribed to optimization updates'
      });
    });

    // Handle optimization cancellation
    socket.on('cancel_optimization', async (optimizationId) => {
      try {
        // Emit cancellation event to all subscribers
        io.to(`optimization:${optimizationId}`).emit('optimization_cancelled', {
          optimizationId,
          timestamp: new Date().toISOString(),
          message: 'Optimization cancelled by user'
        });

        logger.info(`Optimization ${optimizationId} cancelled by user ${userId}`);
      } catch (error) {
        logger.error('Error cancelling optimization:', error);
        socket.emit('error', {
          message: 'Failed to cancel optimization',
          error: error.message
        });
      }
    });

    // Handle real-time chat (if needed)
    socket.on('send_message', (data) => {
      const { room, message } = data;
      
      io.to(room).emit('new_message', {
        userId,
        message,
        timestamp: new Date().toISOString()
      });

      logger.info(`Message sent in room ${room} by user ${userId}`);
    });

    // Handle room joining
    socket.on('join_room', (room) => {
      socket.join(room);
      socket.emit('room_joined', {
        room,
        message: `Joined room: ${room}`
      });

      logger.info(`User ${userId} joined room: ${room}`);
    });

    // Handle room leaving
    socket.on('leave_room', (room) => {
      socket.leave(room);
      socket.emit('room_left', {
        room,
        message: `Left room: ${room}`
      });

      logger.info(`User ${userId} left room: ${room}`);
    });

    // Handle ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong', {
        timestamp: new Date().toISOString()
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} (User: ${userId}, Reason: ${reason})`);
      
      // Clean up any user-specific data
      socket.leaveAll();
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for user ${userId}:`, error);
    });
  });

  // Global error handler
  io.engine.on('connection_error', (err) => {
    logger.error('Socket.IO connection error:', err);
  });

  logger.info('Socket.IO handlers setup completed');
};

/**
 * Emit optimization status update
 */
const emitOptimizationUpdate = (io, optimizationId, status, data = {}) => {
  try {
    io.to(`optimization:${optimizationId}`).emit('optimization_update', {
      optimizationId,
      status,
      data,
      timestamp: new Date().toISOString()
    });

    logger.info(`Optimization update emitted: ${optimizationId} - ${status}`);
  } catch (error) {
    logger.error('Error emitting optimization update:', error);
  }
};

/**
 * Emit optimization progress update
 */
const emitOptimizationProgress = (io, optimizationId, progress, data = {}) => {
  try {
    io.to(`optimization:${optimizationId}`).emit('optimization_progress', {
      optimizationId,
      progress,
      data,
      timestamp: new Date().toISOString()
    });

    logger.debug(`Optimization progress emitted: ${optimizationId} - ${progress}%`);
  } catch (error) {
    logger.error('Error emitting optimization progress:', error);
  }
};

/**
 * Emit optimization completion
 */
const emitOptimizationComplete = (io, optimizationId, result) => {
  try {
    io.to(`optimization:${optimizationId}`).emit('optimization_complete', {
      optimizationId,
      result,
      timestamp: new Date().toISOString()
    });

    logger.info(`Optimization complete emitted: ${optimizationId}`);
  } catch (error) {
    logger.error('Error emitting optimization completion:', error);
  }
};

/**
 * Emit optimization error
 */
const emitOptimizationError = (io, optimizationId, error) => {
  try {
    io.to(`optimization:${optimizationId}`).emit('optimization_error', {
      optimizationId,
      error: {
        message: error.message,
        code: error.code || 'UNKNOWN_ERROR'
      },
      timestamp: new Date().toISOString()
    });

    logger.error(`Optimization error emitted: ${optimizationId} - ${error.message}`);
  } catch (emitError) {
    logger.error('Error emitting optimization error:', emitError);
  }
};

/**
 * Emit system notification to user
 */
const emitUserNotification = (io, userId, notification) => {
  try {
    io.to(`user:${userId}`).emit('notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });

    logger.info(`User notification emitted: ${userId} - ${notification.type}`);
  } catch (error) {
    logger.error('Error emitting user notification:', error);
  }
};

/**
 * Emit system-wide notification
 */
const emitSystemNotification = (io, notification) => {
  try {
    io.emit('system_notification', {
      ...notification,
      timestamp: new Date().toISOString()
    });

    logger.info(`System notification emitted: ${notification.type}`);
  } catch (error) {
    logger.error('Error emitting system notification:', error);
  }
};

/**
 * Emit analytics update
 */
const emitAnalyticsUpdate = (io, userId, analytics) => {
  try {
    io.to(`user:${userId}`).emit('analytics_update', {
      analytics,
      timestamp: new Date().toISOString()
    });

    logger.debug(`Analytics update emitted for user: ${userId}`);
  } catch (error) {
    logger.error('Error emitting analytics update:', error);
  }
};

/**
 * Emit dashboard stats update
 */
const emitDashboardUpdate = (io, userId, stats) => {
  try {
    io.to(`user:${userId}`).emit('dashboard_update', {
      stats,
      timestamp: new Date().toISOString()
    });

    logger.debug(`Dashboard update emitted for user: ${userId}`);
  } catch (error) {
    logger.error('Error emitting dashboard update:', error);
  }
};

/**
 * Get connected users count
 */
const getConnectedUsersCount = (io) => {
  try {
    return io.engine.clientsCount;
  } catch (error) {
    logger.error('Error getting connected users count:', error);
    return 0;
  }
};

/**
 * Get socket statistics
 */
const getSocketStats = (io) => {
  try {
    const stats = {
      connectedUsers: io.engine.clientsCount,
      rooms: Object.keys(io.sockets.adapter.rooms).length,
      timestamp: new Date().toISOString()
    };

    return stats;
  } catch (error) {
    logger.error('Error getting socket stats:', error);
    return null;
  }
};

/**
 * Broadcast to all connected clients
 */
const broadcastToAll = (io, event, data) => {
  try {
    io.emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });

    logger.info(`Broadcast sent: ${event}`);
  } catch (error) {
    logger.error('Error broadcasting to all:', error);
  }
};

/**
 * Broadcast to specific room
 */
const broadcastToRoom = (io, room, event, data) => {
  try {
    io.to(room).emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });

    logger.info(`Broadcast sent to room ${room}: ${event}`);
  } catch (error) {
    logger.error('Error broadcasting to room:', error);
  }
};

module.exports = {
  setupSocketHandlers,
  emitOptimizationUpdate,
  emitOptimizationProgress,
  emitOptimizationComplete,
  emitOptimizationError,
  emitUserNotification,
  emitSystemNotification,
  emitAnalyticsUpdate,
  emitDashboardUpdate,
  getConnectedUsersCount,
  getSocketStats,
  broadcastToAll,
  broadcastToRoom
};
