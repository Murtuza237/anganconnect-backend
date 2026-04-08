const mongoose = require('mongoose');

const tokenBlacklistSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    // TTL index: auto-delete after 30 days (matches JWT expiry)
    expires: 60 * 60 * 24 * 30,
  },
});

module.exports = mongoose.model('TokenBlacklist', tokenBlacklistSchema);
