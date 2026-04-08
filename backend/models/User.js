const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      match: [/^\d{10}$/, 'Mobile must be exactly 10 digits'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [4, 'Password must be at least 4 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: {
        values: ['worker', 'supervisor', 'admin'],
        message: 'Role must be worker, supervisor, or admin',
      },
    },
    awcCode: {
      type: String,
      trim: true,
    },
    awcName: {
      type: String,
      trim: true,
    },
    tehsil: {
      type: String,
      trim: true,
    },
    district: {
      type: String,
      trim: true,
    },
    workerType: {
      type: String,
      enum: ['sheri', 'gramin'],
    },
    areaType: {
      type: String,
      enum: ['urban', 'rural'],
    },
    wardName: {
      type: String,
      trim: true,
    },
    cityName: {
      type: String,
      trim: true,
    },
    villageName: {
      type: String,
      trim: true,
    },
    tehsilName: {
      type: String,
      trim: true,
    },
    districtName: {
      type: String,
      trim: true,
    },
    language: {
      type: String,
      default: 'en',
      enum: ['en', 'hi'],
    },
    centerName: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: mobile + role must be unique together
userSchema.index({ mobile: 1, role: 1 }, { unique: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Transform output: remove password, rename _id to id
userSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    mobile: this.mobile,
    role: this.role,
    awcCode: this.awcCode,
    awcName: this.awcName,
    tehsil: this.tehsil,
    district: this.district,
    language: this.language,
    centerName: this.centerName,
    workerType: this.workerType,
    areaType: this.areaType,
    wardName: this.wardName,
    cityName: this.cityName,
    villageName: this.villageName,
    tehsilName: this.tehsilName,
    districtName: this.districtName,
  };
};

module.exports = mongoose.model('User', userSchema);
