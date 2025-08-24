import { Router } from 'express';
import {
  authLimiter,
  apiLimiter,
} from '../middleware/rate-limit.middleware.js';
import authRoutes from './auth.routes.js';
import expenseRoutes from './expense.routes.js';
import categoryRoutes from './category.routes.js';
import tagRoutes from './tag.routes.js';

const router = Router();

// API Routes with specific rate limits
router.use('/auth', authLimiter, authRoutes); // Stricter limits for auth routes
router.use('/expenses', apiLimiter, expenseRoutes);
router.use('/categories', apiLimiter, categoryRoutes);
router.use('/tags', apiLimiter, tagRoutes);

export default router;
