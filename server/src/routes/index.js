import { Router } from 'express';
import { REDIS } from '../helper/consts.js';
import {
  authLimiter,
  apiLimiter,
} from '../middleware/rate-limit.middleware.js';
import { cacheMiddleware } from '../middleware/cache.middleware.js';
import authRoutes from './auth.routes.js';
import expenseRoutes from './expense.routes.js';
import categoryRoutes from './category.routes.js';
import tagRoutes from './tag.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

// Admin Routes
router.use('/admin', adminRoutes);

// API Routes with specific rate limits and caching
router.use('/auth', authLimiter, authRoutes); // Stricter limits for auth routes
router.use(
  '/expenses',
  apiLimiter,
  cacheMiddleware('expenses', REDIS.CACHE_SHORT), // Short cache for expenses
  expenseRoutes
);
router.use(
  '/categories',
  apiLimiter,
  cacheMiddleware('categories', REDIS.CACHE_LONG), // Longer cache for categories
  categoryRoutes
);
router.use(
  '/tags',
  apiLimiter,
  cacheMiddleware('tags', REDIS.CACHE_MEDIUM), // Medium cache for tags
  tagRoutes
);

export default router;
