const mongoose = require('mongoose');

const dailyTrackingSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  awcCode: { type: String, required: true, index: true },
  trackingDate: { type: String, required: true },
  openedOnTime: { type: Boolean, default: false },
  attendanceCount: { type: Number, default: 0 },
  hcmCount: { type: Number, default: 0 },
  snackCount: { type: Number, default: 0 },
  recordedBy: { type: String, required: true },
  isDeleted: { type: Boolean, default: false },
}, { 
  timestamps: true
});

dailyTrackingSchema.index({ awcCode: 1, updatedAt: 1 });

module.exports = mongoose.model('DailyTracking', dailyTrackingSchema);
