/**
 * Authentication Middleware
 *
 * Validates JWT tokens and protects routes
 */

const { getAuthService } = require('../services');

/**
 * Verify JWT token from Authorization header
 */
async function authenticateToken(req, res, next) {
  try {
    // Get token from Authorization header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access token required'
      });
    }

    // Verify token using Supabase
    const authService = getAuthService();
    const verification = await authService.verifyToken(token);

    if (!verification.valid) {
      return res.status(403).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }

    // Attach user to request object
    req.user = verification.user;
    req.token = token;

    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      error: 'Token verification failed'
    });
  }
}

/**
 * Optional authentication - doesn't fail if no token
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const authService = getAuthService();
      const verification = await authService.verifyToken(token);

      if (verification.valid) {
        req.user = verification.user;
        req.token = token;
      }
    }

    next();
  } catch (error) {
    // Continue without auth
    next();
  }
}

/**
 * Extract token from request
 */
function extractToken(req) {
  const authHeader = req.headers['authorization'];
  return authHeader && authHeader.split(' ')[1];
}

module.exports = {
  authenticateToken,
  optionalAuth,
  extractToken
};
