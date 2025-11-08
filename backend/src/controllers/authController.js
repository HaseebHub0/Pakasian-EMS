const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { validatePassword } = require('../utils/passwordPolicy');
const { logManual } = require('../middlewares/auditMiddleware');

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @desc    Register new user (Admin only)
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { employeeId, name, email, password, role, department, baseSalary } = req.body;

    // Validate password policy
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Password validation failed',
        errors: passwordValidation.errors
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { employeeId }] });
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User with this email or employee ID already exists' 
      });
    }

    // Create user
    const user = await User.create({
      employeeId,
      name,
      email,
      password,
      role,
      department,
      baseSalary
    });

    // Generate token
    const token = generateToken(user._id);

    // Log user creation
    await logManual(req, 'user_create', 'user', user._id, { role, department }, 'success');

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    // Log error but don't fail if audit logging fails
    try {
      await logManual(req, 'user_create', 'user', null, { error: error.message }, 'failed', null);
    } catch (auditError) {
      // Ignore audit logging errors
    }
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide email and password' 
      });
    }

    // Check if user exists (explicitly select password)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      // Log failed login attempt without userId (user doesn't exist) - wrap in try-catch
      try {
        await logManual(req, 'login', 'user', null, { email }, 'failed', null);
      } catch (auditError) {
        // Ignore audit logging errors
      }
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Check if account is locked
    if (user.isAccountLocked()) {
      const lockTimeRemaining = Math.ceil((user.accountLockedUntil - Date.now()) / 60000);
      try {
        await logManual(req, 'login', 'user', user._id, { reason: 'account_locked' }, 'failed', user._id);
      } catch (auditError) {
        // Ignore audit logging errors
      }
      return res.status(403).json({ 
        success: false, 
        message: `Account is locked due to multiple failed login attempts. Please try again after ${lockTimeRemaining} minutes.` 
      });
    }

    // Check if password matches
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      await user.incrementFailedLoginAttempts();
      try {
        await logManual(req, 'login', 'user', user._id, { reason: 'invalid_password' }, 'failed', user._id);
      } catch (auditError) {
        // Ignore audit logging errors
      }
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Reset failed login attempts on successful login
    if (user.failedLoginAttempts > 0) {
      await user.resetFailedLoginAttempts();
    }

    // Check if user is active
    if (user.status !== 'active') {
      try {
        await logManual(req, 'login', 'user', user._id, { reason: 'inactive_account' }, 'failed', user._id);
      } catch (auditError) {
        // Ignore audit logging errors
      }
      return res.status(403).json({ 
        success: false, 
        message: 'Your account is inactive. Contact admin.' 
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Log successful login - wrap in try-catch
    try {
      await logManual(req, 'login', 'user', user._id, {}, 'success', user._id);
    } catch (auditError) {
      // Ignore audit logging errors - don't fail login
    }

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    // Don't log audit for login errors to avoid recursion
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('shiftId');
    
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      error: error.message 
    });
  }
};