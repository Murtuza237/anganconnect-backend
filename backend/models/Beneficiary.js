const mongoose = require('mongoose');

const beneficiarySchema = new mongoose.Schema({
  _id: { type: String, required: true },
  familyId: { type: String, ref: 'Family', required: true, index: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  dob: { type: String, default: null },
  gender: { type: String, default: null },
  aadhaarMasked: { type: String, default: null },
  samagraId: { type: String, default: null },
  isAadhaarVerified: { type: Boolean, default: false },
  isEkycDone: { type: Boolean, default: false },
  lmp: { type: String, default: null },
  edd: { type: String, default: null },
  pregnancyMonth: { type: Number, default: null },
  husbandName: { type: String, default: null },
  isFirstPregnancy: { type: Boolean, default: false },
  awcCode: { type: String, required: true, index: true },
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

beneficiarySchema.index({ awcCode: 1, updatedAt: 1 });

module.exports = mongoose.model('Beneficiary', beneficiarySchema);
