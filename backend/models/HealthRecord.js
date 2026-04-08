const mongoose = require('mongoose');

const healthRecordSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  beneficiaryId: { type: String, ref: 'Beneficiary', required: true, index: true },
  weight: { type: Number, default: null },
  height: { type: Number, default: null },
  muac: { type: Number, default: null },
  nutritionStatus: { type: String, default: null },
  zScore: { type: Number, default: null },
  recordDate: { type: String, required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  recordedBy: { type: String, required: true },
  notes: { type: String, default: null },
  awcCode: { type: String, required: true, index: true }, // Added for easy sync filtering
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

healthRecordSchema.index({ awcCode: 1, updatedAt: 1 });

module.exports = mongoose.model('HealthRecord', healthRecordSchema);
