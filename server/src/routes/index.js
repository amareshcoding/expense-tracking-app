import { Router } from 'express';
import { REDIS } from '../helper/consts.js';
import {
  authLimiter,
  apiLimiter,
} from '../middleware/rate-limit.middleware.js';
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
  expenseRoutes // Cache middleware is configured in expense.routes.js
);
router.use(
  '/categories',
  apiLimiter,
  categoryRoutes // Cache middleware is configured in category.routes.js
);
router.use(
  '/tags',
  apiLimiter,
  tagRoutes // Cache middleware is configured in tag.routes.js
);

export default router;
