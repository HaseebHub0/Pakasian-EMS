const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check if token exists in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized. Please login.' 
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Check if user account is still active
    if (req.user.status !== 'active') {
      return res.status(403).json({ 
        success: false, 
        message: 'Your account is inactive. Contact admin.' 
      });
    }

    // Check if password was changed after token was issued
    if (req.user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({ 
        success: false, 
        message: 'Password was recently changed. Please login again.' 
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized. Invalid token.' 
    });
  }
};