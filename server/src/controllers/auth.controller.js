import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import logger from '../helper/logger.js';
import {
  hashToken,
  generateAccessToken,
  generateRefreshToken,
} from '../helper/auth.helper.js';
import {
  ValidationError,
  AuthenticationError,
  ConflictError,
} from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';
import {
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  getClearCookieOptions,
} from '../helper/cookie.helper.js';

// Handle Google OAuth callback
export const googleAuthCallback = catchAsync(async (req, res) => {
  try {
    const user = req.user; // Passport puts the authenticated user here

    // Generate tokens
    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    const refreshTokenHash = await hashToken(refreshToken);

    // Save refresh token hash
    user.refreshTokenHash = refreshTokenHash;
    await user.save();

    // Set cookies
    res.cookie('accessToken', accessToken, getAccessTokenCookieOptions());
    res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());

    // Redirect to frontend with success
    res.redirect(`${process.env.FRONTEND_URL}/login/success`);
  } catch (error) {
    logger.error('Google auth callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/login/error`);
  }
});

// Register user
export const registerUser = catchAsync(async (req, res) => {
  const { name, email, password, isAdmin } = req.body;

  if (!name || !email || !password) {
    throw ValidationError('Please add all fields');
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    throw ConflictError('User already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: isAdmin ? 'admin' : 'user',
  });

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());
  res.cookie('accessToken', accessToken, getAccessTokenCookieOptions());

  res.status(201).json({
    _id: user.id,
    name: user.name,
    email: user.email,
  });

  logger.info('User registered successfully', {
    userId: user.id,
    email: user.email,
  });
});

// Login user
export const loginUser = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.comparePassword(password))) {
    logger.warn('Failed login attempt', { email });
    throw AuthenticationError('Invalid credentials');
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie('refreshToken', refreshToken, getRefreshTokenCookieOptions());
  res.cookie('accessToken', accessToken, getAccessTokenCookieOptions());

  res.json({
    _id: user.id,
    name: user.name,
    email: user.email,
  });

  logger.info('User logged in successfully', {
    userId: user.id,
    email: user.email,
  });
});

// Get user data
export const getMe = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) {
    throw AuthenticationError('User not found');
  }

  const { refreshTokenHash, ...userData } = user.toObject();
  res.json(userData);
});

// Refresh access token
export const refreshToken = catchAsync(async (req, res) => {
  const { refreshToken } = req.cookies;
  if (!refreshToken) {
    throw AuthenticationError('Refresh token not found');
  }

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const user = await User.findOne({
    _id: decoded.id,
    refreshTokenHash: hashToken(refreshToken),
  });

  if (!user) {
    throw AuthenticationError('Invalid refresh token');
  }

  const newAccessToken = generateAccessToken(user._id);
  const newRefreshToken = generateRefreshToken(user._id);

  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  res.cookie('refreshToken', newRefreshToken, getRefreshTokenCookieOptions());
  res.cookie('accessToken', newAccessToken, getAccessTokenCookieOptions());

  res.json({ message: 'Tokens refreshed successfully' });
});

// Logout user
export const logoutUser = catchAsync(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const userId = req.user.id;

  const result = await User.findOneAndUpdate(
    {
      _id: userId,
      refreshTokenHash: hashToken(refreshToken),
    },
    { refreshTokenHash: null }
  );

  if (!result) {
    logger.warn('Logout attempted with invalid token', { userId });
  } else {
    logger.info('User logged out successfully', { userId });
  }

  res.cookie('refreshToken', '', getClearCookieOptions());
  res.cookie('accessToken', '', getClearCookieOptions());

  res.status(200).json({ message: 'Logged out successfully' });
});
