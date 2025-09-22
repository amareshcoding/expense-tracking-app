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

const router = express.Router();

router.use(protect);

// Search endpoint should be before the main routes to avoid conflicts with other endpoints
router.get('/search', searchCategories);

router
  .route('/')
  .get(getCategories)
  .post(createCategoryValidation, validate, createCategory);

router.route('/:id').put(updateCategory).delete(deleteCategory);

export default router;
