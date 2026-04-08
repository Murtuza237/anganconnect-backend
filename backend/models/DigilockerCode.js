const mongoose = require('mongoose');

const digilockerCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model('DigilockerCode', digilockerCodeSchema);
