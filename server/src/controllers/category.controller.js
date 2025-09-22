import Category from '../models/category.model.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';
import logger from '../helper/logger.js';
import { deleteCacheByPattern } from '../config/redis.js';

// Get all categories (both global and user-specific)
export const getCategories = catchAsync(async (req, res) => {
  const categories = await Category.find({
    $or: [{ isGlobal: true }, { user: req.user.id }],
  }).sort({ isGlobal: -1, name: 1 }); // Global categories first, then alphabetically
  res.json(categories);
});

// Create a new category (admin for global, user for personal)
export const createCategory = catchAsync(async (req, res) => {
  const { name, description, color, icon, isGlobal = false } = req.body;

  // Only admins can create global categories
  if (isGlobal && !req.user.isAdmin()) {
    throw ForbiddenError('Only admins can create global categories');
  }

  if (req.user.isAdmin() && !isGlobal) {
    throw ValidationError('Admin users must create global categories');
  }

  if (!name) {
    throw ValidationError('Please provide a category name');
  }

  // Check if category already exists (global or user-specific)
  const existingCategory = await Category.findOne({
    name: name.trim(),
    $or: [{ isGlobal: true }, { user: req.user.id }],
  });

  if (existingCategory) {
    throw ConflictError('Category already exists');
  }

  const category = await Category.create({
    name: name.trim(),
    description: description?.trim(),
    color,
    icon,
    isGlobal,
    user: isGlobal ? undefined : req.user.id,
  });

  // Invalidate all category-related caches
  await redisClient.del(await redisClient.keys('categories:*'));

  // Invalidate all categories-related caches
  await deleteCacheByPattern('categories:*');

  logger.info(
    `New ${isGlobal ? 'global' : 'user'} category created: ${category.name}`
  );
  res.status(201).json(category);
});

// Update a category
export const updateCategory = catchAsync(async (req, res) => {
  const { id } = req.params;

  const category = await Category.findById(id);

  if (!category) {
    return res.status(404).json({ message: 'Category not found' });
  }

  // Check ownership
  if (category.user.toString() !== req.user.id) {
    return res.status(401).json({ message: 'User not authorized' });
  }

  const { name } = req.body;
  if (name) {
    // Check if the new name already exists for another category
    const existingCategory = await Category.findOne({
      name: name.trim(),
      user: req.user.id,
      _id: { $ne: req.params.id },
    });

    if (existingCategory) {
      return res.status(400).json({ message: 'Category name already exists' });
    }
  }

  const updatedCategory = await Category.findByIdAndUpdate(
    req.params.id,
    { ...req.body, name: req.body.name?.trim() },
    { new: true }
  );

  // Invalidate all categories-related caches
  await deleteCacheByPattern('categories:*');

  res.json(updatedCategory);
});

// Delete a category
export const deleteCategory = catchAsync(async (req, res) => {
  const { id } = req.params;

  const category = await Category.findById(id);
  if (!category) {
    throw NotFoundError('Category not found');
  }

  // Check permissions
  if (category.isGlobal && !req.user.isAdmin()) {
    throw ForbiddenError('Only admins can delete global categories');
  }

  if (req.user.isAdmin() && !category.isGlobal) {
    throw ValidationError('Admin users can only delete global categories');
  }

  if (!category.isGlobal && category.user.toString() !== req.user.id) {
    throw ForbiddenError('You can only delete your own categories');
  }

  await category.deleteOne();

  // Invalidate all categories-related caches
  await deleteCacheByPattern('categories:*');

  logger.info(
    `${category.isGlobal ? 'Global' : 'User'} category deleted: ${
      category.name
    }`
  );
  res.json({ message: 'Category deleted successfully' });
});

// Search categories by name
export const searchCategories = catchAsync(async (req, res) => {
  const { query } = req.query;
  if (!query) {
    throw ValidationError('Please provide a search query');
  }

  // Create case-insensitive regex for partial matches
  const searchRegex = new RegExp(query.trim(), 'i');

  const categories = await Category.find({
    name: searchRegex,
    $or: [{ isGlobal: true }, { user: req.user.id }],
  })
    .sort({ isGlobal: -1, name: 1 })
    .select('name color icon description isGlobal');

  // Add a flag if the tag matches exactly (useful for tag creation UI)
  const categoriesWithExactMatch = categories.map((category) => ({
    ...category.toObject(),
    exactMatch: category.name.toLowerCase() === query.trim().toLowerCase(),
  }));

  res.json(categories);
});
