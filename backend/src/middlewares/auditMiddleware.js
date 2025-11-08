const AuditLog = require('../models/AuditLog');

/**
 * Audit logging middleware
 * Logs all critical operations
 */
const auditLog = (action, resource) => {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);
    
    // Override json method to log after response
    res.json = function(data) {
      // Log the action
      logAction(req, action, resource, data.success !== false ? 'success' : 'failed', data)
        .catch(err => console.error('Audit log error:', err));
      
      // Call original json method
      return originalJson(data);
    };
    
    next();
  };
};

/**
 * Log an action
 */
const logAction = async (req, action, resource, status = 'success', responseData = {}) => {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    const userAgent = req.headers['user-agent'];
    
    // Get userId from req.user if available
    const logUserId = req.user?.id || req.user?._id;
    
    // Skip logging if no userId and it's not a login attempt
    if (!logUserId && action !== 'login') {
      return; // Don't log if no user context (except for login attempts)
    }
    
    await AuditLog.create({
      userId: logUserId || undefined,
      action,
      resource,
      resourceId: req.params?.id || responseData?.data?._id || responseData?.data?.id,
      details: {
        method: req.method,
        path: req.path,
        query: req.query,
        body: sanitizeBody(req.body),
        response: sanitizeResponse(responseData)
      },
      ipAddress,
      userAgent,
      status,
      errorMessage: status === 'failed' ? responseData.message : undefined
    });
  } catch (error) {
    console.error('Failed to create audit log:', error.message);
  }
};

/**
 * Sanitize request body (remove sensitive data)
 */
const sanitizeBody = (body) => {
  if (!body) return {};
  
  const sanitized = { ...body };
  // Remove sensitive fields
  delete sanitized.password;
  delete sanitized.token;
  delete sanitized.secret;
  
  return sanitized;
};

/**
 * Sanitize response data
 */
const sanitizeResponse = (data) => {
  if (!data) return {};
  
  // Only log essential response info
  return {
    success: data.success,
    message: data.message,
    count: data.count
  };
};

/**
 * Manual log function for custom logging
 */
const logManual = async (req, action, resource, resourceId = null, details = {}, status = 'success', userId = null) => {
  try {
    // Use provided userId or get from req.user, or skip if neither exists
    const logUserId = userId || req.user?.id || req.user?._id;
    
    // Skip logging if no userId and it's not a login attempt
    if (!logUserId && action !== 'login') {
      return; // Don't log if no user context (except for login attempts)
    }

    const ipAddress = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    const userAgent = req.headers['user-agent'];
    
    await AuditLog.create({
      userId: logUserId || undefined, // Set to undefined if null
      action,
      resource,
      resourceId,
      details,
      ipAddress,
      userAgent,
      status
    });
  } catch (error) {
    // Don't throw error, just log it
    console.error('Failed to create manual audit log:', error.message);
  }
};

module.exports = {
  auditLog,
  logManual
};

