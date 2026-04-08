const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/v1/auth/login ─────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { mobile, password, role } = req.body;

    // Validate input
    if (!mobile || !password || !role) {
      return res.status(400).json({
        message: 'Please provide mobile number, password, and role.',
      });
    }

    // Validate mobile format
    if (!/^\d{10}$/.test(mobile)) {
      return res.status(400).json({
        message: 'Mobile number must be exactly 10 digits.',
      });
    }

    // Validate role
    const validRoles = ['worker', 'supervisor', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: 'Role must be one of: worker, supervisor, or admin.',
      });
    }

    // Find user by mobile + role
    const user = await User.findOne({ mobile, role });
    if (!user) {
      return res.status(401).json({
        message: 'No account found with this mobile number and role. Please check your credentials.',
      });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Incorrect password. Please try again.',
      });
    }

    const payload = {
      userId: user._id.toString(),
      mobile: user.mobile,
      role: user.role,
      awcCode: user.awcCode,
      awcName: user.awcName,
      tehsil: user.tehsil,
      district: user.district,
      workerType: user.workerType,
      areaType: user.areaType,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });

    // Return token + user object
    res.status(200).json({
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({
      message: 'Something went wrong during login. Please try again later.',
    });
  }
});

// ─── POST /api/v1/auth/logout ────────────────────────────
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // Add token to blacklist
    await TokenBlacklist.create({ token: req.token });

    res.status(200).json({
      message: 'Logged out successfully.',
    });
  } catch (err) {
    console.error('Logout error:', err.message);
    res.status(500).json({
      message: 'Something went wrong during logout. Please try again.',
    });
  }
});

// ─── GET /api/v1/auth/me ─────────────────────────────────
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({
        message: 'User account not found. It may have been deleted.',
      });
    }

    res.status(200).json({
      user: user.toPublicJSON(),
    });
  } catch (err) {
    console.error('Get me error:', err.message);
    res.status(500).json({
      message: 'Could not retrieve user profile. Please try again.',
    });
  }
});

// ─── POST /api/v1/auth/refresh ───────────────────────────
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    // Verify user still exists
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({
        message: 'User account not found. Cannot refresh token.',
      });
    }

    // Blacklist the old token
    await TokenBlacklist.create({ token: req.token });

    // Issue a new token with fresh expiry
    const payload = {
      userId: user._id.toString(),
      mobile: user.mobile,
      role: user.role,
      awcCode: user.awcCode,
      awcName: user.awcName,
      tehsil: user.tehsil,
      district: user.district,
      workerType: user.workerType,
      areaType: user.areaType,
    };

    const newToken = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    });

    res.status(200).json({
      token: newToken,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    console.error('Refresh error:', err.message);
    res.status(500).json({
      message: 'Could not refresh token. Please log in again.',
    });
  }
});

module.exports = router;
