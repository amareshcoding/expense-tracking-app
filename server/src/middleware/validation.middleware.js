import { body, validationResult } from 'express-validator';

export const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 3 }) // Minimum length of 3 characters
    .withMessage('Name must be at least 2 characters long'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    // .normalizeEmail(), // Sanitize email
    .toLowerCase(),

  body('password')
    .trim()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 }) // Minimum length of 8 characters
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/) // At least one uppercase, one lowercase, one number and one special character
    .withMessage(
      'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character'
    ),
];

export const loginValidation = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .toLowerCase(),

  body('password').trim().notEmpty().withMessage('Password is required'),
];

export const createCategoryValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Category name must be between 2 and 50 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Description cannot exceed 200 characters'),

  body('color')
    .optional()
    .trim()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Color must be a valid hex color code (e.g., #FF0000)'),

  body('icon')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Icon name must be between 1 and 50 characters'),

  body('isGlobal')
    .optional()
    .isBoolean()
    .withMessage('isGlobal must be a boolean value'),
];

export const createTagValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Tag name is required')
    .custom((value) => {
      if (!value.startsWith('#')) {
        throw new Error('Tag name must start with #');
      }
      // Ensure there's at least one character after #
      if (value.length < 2) {
        throw new Error('Tag name must contain characters after #');
      }
      return true;
    }),

  body('color')
    .optional()
    .isHexColor()
    .withMessage('Color must be a valid hex color code'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Description must not exceed 200 characters'),

  body('isGlobal')
    .optional()
    .isBoolean()
    .withMessage('isGlobal must be a boolean value'),
];

export const createExpenseValidation = [
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be a positive number')
    .custom((value) => {
      // Ensure no more than 2 decimal places
      if (value.toString().split('.')[1]?.length > 2) {
        throw new Error('Amount cannot have more than 2 decimal places');
      }
      return true;
    }),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 3, max: 200 })
    .withMessage('Description must be between 3 and 200 characters'),

  body('category')
    .optional()
    .isMongoId()
    .withMessage('Invalid category ID format'),

  body('paymentMethod')
    .optional()
    .isIn([
      'CASH',
      'CREDIT_CARD',
      'DEBIT_CARD',
      'UPI',
      'NET_BANKING',
      'WALLET',
      'OTHER',
    ])
    .withMessage('Invalid payment method'),

  body('date')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format. Use ISO 8601 format (YYYY-MM-DD)')
    .custom((value) => {
      const date = new Date(value);
      const now = new Date();
      if (date > now) {
        throw new Error('Date cannot be in the future');
      }
      return true;
    }),

  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
    .custom((value) => {
      if (value && value.length > 10) {
        throw new Error('Cannot add more than 10 tags to an expense');
      }
      return true;
    }),

  body('tags.*').optional().isMongoId().withMessage('Invalid tag ID format'),

  // Add any custom async validations if needed
  // For example, checking if categories and tags exist
  body('category').custom(async (categoryId, { req }) => {
    if (!categoryId) return true;
    const Category = require('../models/category.model.js').default;
    const category = await Category.findOne({
      _id: categoryId,
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (!category) {
      throw new Error('Category not found or not accessible');
    }
    return true;
  }),

  body('tags').custom(async (tags, { req }) => {
    if (!tags || !Array.isArray(tags) || tags.length === 0) return true;
    const Tag = require('../models/tag.model.js').default;
    const foundTags = await Tag.find({
      _id: { $in: tags },
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (foundTags.length !== tags.length) {
      throw new Error('One or more tags are invalid or not accessible');
    }
    return true;
  }),
];

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation Error',
      errors: errors.array().map((err) => ({
        field: err.param,
        message: err.msg,
      })),
    });
  }
  next();
};
