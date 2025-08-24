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

const router = express.Router();

router.use(protect);

// Search endpoint should be before the main routes to avoid conflicts with other endpoints
router.get('/search', searchTags);

router.route('/').get(getTags).post(createTagValidation, validate, createTag);

router.route('/:id').put(updateTag).delete(deleteTag);

export default router;
