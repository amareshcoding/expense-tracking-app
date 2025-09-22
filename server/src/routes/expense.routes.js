import express from 'express';
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseStats,
} from '../controllers/expense.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { cacheMiddleware } from '../middleware/cache.middleware.js';
import {
  createExpenseValidation,
  validate,
} from '../middleware/validation.middleware.js';
import { REDIS } from '../helper/consts.js';

const router = express.Router();

// Apply authentication middleware first
router.use(protect);

// Define routes with caching where needed
router
  .route('/')
  .get(
    // Apply cache middleware after authentication
    cacheMiddleware('expenses', REDIS.CACHE_SHORT),
    getExpenses
  )
  .post(createExpenseValidation, validate, createExpense);

router
  .route('/stats')
  .get(cacheMiddleware('expenses:stats', REDIS.CACHE_MEDIUM), getExpenseStats);

router.route('/:id').put(updateExpense).delete(deleteExpense);

export default router;
