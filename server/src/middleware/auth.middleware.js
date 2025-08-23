import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import logger from '../helper/logger.js';
import { AuthenticationError } from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';

export const protect = catchAsync(async (req, res, next) => {
  // Get access token from cookie
  const accessToken = req.cookies.accessToken;
  if (!accessToken) {
    throw AuthenticationError('Not authorized, no token');
  }

  try {
    // Verify access token
    const decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
    // Get user from token
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      throw AuthenticationError('User not found');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      logger.warn('Access token expired', { userId: error.decoded?.id });
      throw AuthenticationError('Token expired', true);
    }
    if (error.name === 'JsonWebTokenError') {
      logger.warn('Invalid token', { error: error.message });
      throw AuthenticationError('Invalid token');
    }
    throw error;
  }
});
