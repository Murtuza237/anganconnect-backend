const mongoose = require('mongoose');

const digilockerStateSchema = new mongoose.Schema({
  state: { type: String, required: true, unique: true },
  beneficiaryId: { type: String, required: true },
  userId: { type: String },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

module.exports = mongoose.model('DigilockerState', digilockerStateSchema);
