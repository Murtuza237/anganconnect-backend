const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  beneficiaryId: { type: String, ref: 'Beneficiary', default: null },
  familyId: { type: String, ref: 'Family', default: null },
  docType: { type: String, required: true },
  localUri: { type: String, default: null },
  cloudUrl: { type: String, default: null },
  fileName: { type: String, default: null },
  documentName: { type: String, default: null },
  fileSize: { type: Number, default: null },
  uploadedBy: { type: String, required: true },
  source: { type: String, default: null },
  isDigiLockerVerified: { type: Boolean, default: false },
  isUploaded: { type: Boolean, default: false },
  awcCode: { type: String, required: true, index: true }, // Added for easy sync filtering
  isDeleted: { type: Boolean, default: false },
}, { timestamps: true });

documentSchema.index({ awcCode: 1, updatedAt: 1 });

module.exports = mongoose.model('Document', documentSchema);
