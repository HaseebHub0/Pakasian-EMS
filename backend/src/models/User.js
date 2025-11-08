const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  employeeId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: [true, 'Name is required']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Password by default nahi aayega queries me
  },
  passwordChangedAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  accountLockedUntil: Date,
  phone: String,
  role: {
    type: String,
    enum: ['employee', 'hr', 'accountant', 'admin'],
    default: 'employee'
  },
  department: String,
  designation: String,
  joiningDate: {
    type: Date,
    default: Date.now
  },
  shiftId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shift'
  },
  baseSalary: {
    type: Number,
    default: 0
  },
  allowances: {
    transport: { type: Number, default: 0 },
    housing: { type: Number, default: 0 },
    medical: { type: Number, default: 0 }
  },
  leaveBalance: {
    casual: { type: Number, default: 12 },
    sick: { type: Number, default: 10 },
    annual: { type: Number, default: 15 }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'terminated'],
    default: 'active'
  },
  profileImage: String
}, {
  timestamps: true
});

// Password hash karna before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  // If password is being changed (not new user), set passwordChangedAt
  if (!this.isNew && this.isModified('password')) {
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1 second to ensure token was created before password change
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Check if password was changed after token was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Reset failed login attempts
userSchema.methods.resetFailedLoginAttempts = function() {
  this.failedLoginAttempts = 0;
  this.accountLockedUntil = undefined;
  return this.save({ validateBeforeSave: false });
};

// Increment failed login attempts
userSchema.methods.incrementFailedLoginAttempts = async function() {
  this.failedLoginAttempts += 1;
  
  // Lock account after 5 failed attempts for 30 minutes
  if (this.failedLoginAttempts >= 5) {
    this.accountLockedUntil = Date.now() + 30 * 60 * 1000; // 30 minutes
  }
  
  return this.save({ validateBeforeSave: false });
};

// Check if account is locked
userSchema.methods.isAccountLocked = function() {
  if (this.accountLockedUntil && this.accountLockedUntil > Date.now()) {
    return true;
  }
  return false;
};

// Password verify karne ka method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);