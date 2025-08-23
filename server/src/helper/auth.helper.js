import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Hash refresh token for storage
export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Generate Access Token (short-lived)
export const generateAccessToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: '15m', // 15 minutes
  });
};

// Generate Refresh Token (long-lived)
export const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d', // 7 days
  });
};
