import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import connectDB from './src/config/database.js';
import {
  globalLimiter,
  authLimiter,
  apiLimiter,
} from './src/middleware/rate-limit.middleware.js';
import authRoutes from './src/routes/auth.routes.js';
import expenseRoutes from './src/routes/expense.routes.js';
import categoryRoutes from './src/routes/category.routes.js';
import tagRoutes from './src/routes/tag.routes.js';
import logger, { requestLogger } from './src/helper/logger.js';
import { errorHandler } from './src/errors/error-handler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env vars
dotenv.config();

// Create Express app
const app = express();

// Create API router
const apiRouter = express.Router();

// Middleware
app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? 'your-frontend-domain.com'
        : 'http://localhost:3000',
    credentials: true, // Allow cookies with CORS
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Add request logger middleware
app.use(requestLogger);

// Apply global rate limiter to all requests
app.use(globalLimiter);

// API Routes with specific rate limits
apiRouter.use('/auth', authLimiter, authRoutes); // Stricter limits for auth routes
apiRouter.use('/expenses', apiLimiter, expenseRoutes);
apiRouter.use('/categories', apiLimiter, categoryRoutes);
apiRouter.use('/tags', apiLimiter, tagRoutes);

// Mount API routes with /api prefix
app.use('/api', apiRouter);

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  try {
    // Connect to database
    await connectDB();
    logger.info('MongoDB Connected Successfully');
    logger.info(`Server running on port ${PORT}`);
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
});
