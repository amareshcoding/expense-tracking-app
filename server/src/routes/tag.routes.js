import express from 'express';
import {
  getTags,
  createTag,
  updateTag,
  deleteTag,
  searchTags,
} from '../controllers/tag.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  createTagValidation,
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
  cacheMiddleware('tags:search', REDIS.CACHE_SHORT),
  searchTags
);

// Main routes with appropriate caching
router
  .route('/')
  .get(cacheMiddleware('tags', REDIS.CACHE_MEDIUM), getTags)
  .post(createTagValidation, validate, createTag);

router.route('/:id').put(updateTag).delete(deleteTag);

export default router;
