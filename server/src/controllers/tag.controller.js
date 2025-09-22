import Tag from '../models/tag.model.js';
import { deleteCacheByPattern } from '../config/redis.js';
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';
import logger from '../helper/logger.js';

// Get all tags (both global and user-specific)
export const getTags = catchAsync(async (req, res) => {
  const tags = await Tag.find({
    $or: [{ isGlobal: true }, { user: req.user.id }],
  }).sort({ isGlobal: -1, name: 1 }); // Global tags first, then alphabetically
  res.json(tags);
});

// Create a new tag (admin for global, user for personal)
export const createTag = catchAsync(async (req, res) => {
  const { name, color, description, isGlobal = false } = req.body;

  // Only admins can create global tags
  if (isGlobal && !req.user.isAdmin()) {
    throw ForbiddenError('Only admins can create global tags');
  }

  if (req.user.isAdmin() && !isGlobal) {
    throw ValidationError('Admin users must create global tags');
  }

  // Check if tag already exists (global or user-specific)
  const existingTag = await Tag.findOne({
    name: name.trim(),
    $or: [{ isGlobal: true }, { user: req.user.id }],
  });

  if (existingTag) {
    throw ConflictError('Tag already exists');
  }

  const tag = await Tag.create({
    name: name.trim(),
    color,
    description: description?.trim(),
    isGlobal,
    user: isGlobal ? undefined : req.user.id,
  });

  // Invalidate all tag-related caches
  await deleteCacheByPattern('tags:*');

  logger.info(`New ${isGlobal ? 'global' : 'user'} tag created: ${tag.name}`);
  res.status(201).json(tag);
});

// Update a tag
export const updateTag = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { name, color, description } = req.body;

  const tag = await Tag.findById(id);
  if (!tag) {
    throw NotFoundError('Tag not found');
  }

  // Check permissions
  if (tag.isGlobal && !req.user.isAdmin()) {
    throw ForbiddenError('Only admins can update global tags');
  }

  if (req.user.isAdmin() && !tag.isGlobal) {
    throw ValidationError('Admin users can only update global tags');
  }

  if (!tag.isGlobal && tag.user.toString() !== req.user.id) {
    throw ForbiddenError('You can only update your own tags');
  }

  if (name) {
    // Check if the new name already exists
    const existingTag = await Tag.findOne({
      name: name.trim(),
      _id: { $ne: id },
      $or: [{ isGlobal: tag.isGlobal }, { user: req.user.id }],
    });

    if (existingTag) {
      throw ConflictError('Tag name already exists');
    }
  }

  const updatedTag = await Tag.findByIdAndUpdate(
    id,
    {
      name: name?.trim(),
      color,
      description: description?.trim(),
    },
    { new: true }
  );

  // Invalidate all tag-related caches
  await deleteCacheByPattern('tags:*');

  logger.info(`Tag updated: ${updatedTag.name}`);
  res.json(updatedTag);
});

// Delete a tag
export const deleteTag = catchAsync(async (req, res) => {
  const { id } = req.params;

  const tag = await Tag.findById(id);
  if (!tag) {
    throw NotFoundError('Tag not found');
  }

  // Check permissions
  if (tag.isGlobal && !req.user.isAdmin()) {
    throw ForbiddenError('Only admins can delete global tags');
  }

  if (req.user.isAdmin() && !tag.isGlobal) {
    throw ValidationError('Admin users can only delete global tags');
  }

  if (!tag.isGlobal && tag.user.toString() !== req.user.id) {
    throw ForbiddenError('You can only delete your own tags');
  }

  await tag.deleteOne();

  // Invalidate all tag-related caches
  await deleteCacheByPattern('tags:*');

  logger.info(`${tag.isGlobal ? 'Global' : 'User'} tag deleted: ${tag.name}`);
  res.json({ message: 'Tag deleted successfully' });
});

// Search tags by name
export const searchTags = catchAsync(async (req, res) => {
  const { query } = req.query;

  if (!query) {
    throw ValidationError('Search query is required');
  }

  // Create case-insensitive regex for partial matches
  const searchRegex = new RegExp(query.trim(), 'i');

  // Search in both global tags and user's tags
  const tags = await Tag.find({
    name: searchRegex,
    $or: [{ isGlobal: true }, { user: req.user.id }],
  })
    .sort({ isGlobal: -1, name: 1 }) // Global tags first, then alphabetically
    .select('name color description isGlobal'); // Only return necessary fields

  // Add a flag if the tag matches exactly (useful for tag creation UI)
  const tagsWithExactMatch = tags.map((tag) => ({
    ...tag.toObject(),
    exactMatch: tag.name.toLowerCase() === query.trim().toLowerCase(),
  }));

  res.json(tagsWithExactMatch);
});
