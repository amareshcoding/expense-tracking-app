import express from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  searchCategories,
} from '../controllers/category.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  createCategoryValidation,
  validate,
} from '../middleware/validation.middleware.js';
import { cacheMiddleware } from '../middleware/cache.middleware.js';
import { REDIS } from '../helper/consts.js';

const router = express.Router();

// Apply authentication first
router.use(protect);

// Search endpoint with caching
router.get(
  '/search',
  cacheMiddleware('categories:search', REDIS.CACHE_SHORT),
  searchCategories
);

// Main routes with appropriate caching
router
  .route('/')
  .get(cacheMiddleware('categories', REDIS.CACHE_LONG), getCategories)
  .post(createCategoryValidation, validate, createCategory);

router.route('/:id').put(updateCategory).delete(deleteCategory);

export default router;
