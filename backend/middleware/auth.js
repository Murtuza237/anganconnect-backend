const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../models/TokenBlacklist');

/**
 * authenticateToken middleware
 * Extracts Bearer token → verifies JWT → checks blacklist → attaches req.user
 */
const authenticateToken = async (req, res, next) => {
  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Access denied. No authentication token provided.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Access denied. Invalid token format.',
      });
    }

    // 2. Verify JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          message: 'Your session has expired. Please log in again.',
        });
      }
      return res.status(401).json({
        message: 'Invalid authentication token. Please log in again.',
      });
    }

    // 3. Check if token is blacklisted
    const isBlacklisted = await TokenBlacklist.findOne({ token });
    if (isBlacklisted) {
      return res.status(401).json({
        message: 'This session has been logged out. Please log in again.',
      });
    }

    // 4. Attach decoded user to request and the raw token
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err.message);
    return res.status(401).json({
      message: 'Authentication failed. Please try again.',
    });
  }
};

/**
 * enforceAWCScope middleware
 * Automatically attaches the authenticated worker's awcCode to req.awcFilter
 * so that any Mongoose search filter intrinsically rejects out-of-scope reads.
 */
const enforceAWCScope = (req, res, next) => {
  if (!req.user || !req.user.awcCode) {
    return res.status(403).json({
      message: 'Data isolation failure. Authenticated user has no AWC Code attached.',
    });
  }
  req.awcFilter = { awcCode: req.user.awcCode };
  next();
};

module.exports = { authenticateToken, enforceAWCScope };
