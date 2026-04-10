const mongoose = require('mongoose');

const familySchema = new mongoose.Schema({
  _id: { type: String, required: true }, // Matches WatermelonDB string UUIDs
  headName: { type: String, required: true },
  mobile: { type: String, default: null },
  address: { type: String, default: null },
  village: { type: String, default: null },
  tehsil: { type: String, default: null },
  ward: { type: String, default: null },
  city: { type: String, default: null },
  rationCard: { type: String, default: null },
  awcCode: { type: String, required: true, index: true },
  memberCount: { type: Number, default: 0 },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  isDeleted: { type: Boolean, default: false },
}, { 
  timestamps: true // Automatically manages createdAt and updatedAt
});

// Compound index for efficient sync pull queries
familySchema.index({ awcCode: 1, updatedAt: 1 });

module.exports = mongoose.model('Family', familySchema);
