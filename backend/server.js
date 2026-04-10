require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/auth');
const syncRoutes = require('./routes/sync');
const mockDigilockerRoutes = require('./routes/mockDigilocker');
const digilockerRoutes = require('./routes/digilocker');

const app = express();

// ─── Middleware ───────────────────────────────────────────
app.use(helmet());

// CORS — allow Railway URL, localhost dev, and any mobile client origin
app.use(cors({
  origin: [
    'http://localhost:8081',
    'http://localhost:19006',
    'https://anganconnect-backend-production.up.railway.app',
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
// Also allow all origins for mobile clients (React Native sends no origin header)
app.use((req, res, next) => {
  if (!req.headers.origin) {
    res.header('Access-Control-Allow-Origin', '*');
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/digilocker', digilockerRoutes);
app.use('/mock-digilocker', mockDigilockerRoutes);

// Welcome route for /api/v1
app.get('/api/v1', (req, res) => {
  res.json({
    message: 'Welcome to AnganConnect API',
    status: 'online',
    version: '1.0.0'
  });
});

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  res.status(err.statusCode || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

// ─── Database + Server Start ─────────────────────────────
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/anganconnect';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    
    // Add simple ping log for debugging mobile connection
    app.use((req, res, next) => {
      console.log(`📡 [${new Date().toISOString()}] ${req.method} ${req.url} from ${req.ip}`);
      next();
    });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server running on all interfaces at port ${PORT}`);
      console.log(`📍 Local: http://localhost:${PORT}/api/v1`);
      console.log(`📍 Railway: https://anganconnect-backend-production.up.railway.app/api/v1`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });

module.exports = app;
