import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import connectDB from './src/config/database.js';
import { globalLimiter } from './src/middleware/rate-limit.middleware.js';
import apiRoutes from './src/routes/index.js';
import logger, { requestLogger } from './src/helper/logger.js';
import { errorHandler } from './src/errors/error-handler.js';
import passport from './src/config/passport.js';
import redisClient, { checkRedisConnection } from './src/config/redis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env vars
dotenv.config();

// Create Express app
const app = express();

// Security Middleware
app.use(helmet()); // Adds various HTTP headers for security
app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? process.env.FRONTEND_URL
        : 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body Parsing Middleware
app.use(express.json()); // { limit: '10kb' } Limit body size for security
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Compression Middleware
app.use(compression()); // Compress responses

// Request Logging
app.use(requestLogger);

// Initialize Passport
app.use(passport.initialize());

// Apply global rate limiter to all requests
app.use(globalLimiter);

// Mount all API routes with /api prefix
app.use('/api', apiRoutes);

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  try {
    // Connect to database
    await connectDB();

    // Check Redis connection
    await checkRedisConnection();
    
    logger.info(`Server running on port ${PORT}`);
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection:', err);
  // Close server & exit process
  server.close(() => {
    logger.error('Server closed due to unhandled promise rejection');
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  // Close server & exit process
  server.close(() => {
    logger.error('Server closed due to uncaught exception');
    process.exit(1);
  });
});

// Graceful shutdown on SIGTERM
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Performing graceful shutdown...');

  Promise.all([
    redisClient.quit(),
    new Promise((resolve) => server.close(resolve)),
  ])
    .then(() => {
      logger.info('Redis connection and server closed gracefully');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Error during graceful shutdown:', err);
      process.exit(1);
    });
});
