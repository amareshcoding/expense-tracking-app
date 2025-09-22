import Expense from '../models/expense.model.js';
import Category from '../models/category.model.js';
import Tag from '../models/tag.model.js';
import { suggestCategory } from '../services/category.service.js';
import {
  ValidationError,
  NotFoundError,
  ForbiddenError,
} from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';
import logger from '../helper/logger.js';
import { clearExpenseRelatedCaches } from '../helper/cache.js';

// Get all expenses with pagination and filters
export const getExpenses = catchAsync(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    startDate,
    endDate,
    category,
    tags,
    minAmount,
    maxAmount,
    sortBy = 'date',
    sortOrder = 'desc',
    paymentMethod,
  } = req.query;

  // Build query
  const query = { user: req.user.id };

  // Date range filter
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  // Category filter
  if (category) {
    query.category = category;
  }

  // Tags filter (if multiple tags, find expenses with any of these tags)
  if (tags) {
    query.tags = { $in: tags.split(',') };
  }

  // Amount range filter
  if (minAmount || maxAmount) {
    query.amount = {};
    if (minAmount) query.amount.$gte = Number(minAmount);
    if (maxAmount) query.amount.$lte = Number(maxAmount);
  }

  // Payment method filter
  if (paymentMethod) {
    query.paymentMethod = paymentMethod;
  }

  // Validate sort field
  const allowedSortFields = ['date', 'amount', 'createdAt'];
  const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'date';

  // Build sort options
  const sortOptions = {};
  sortOptions[finalSortBy] = sortOrder === 'desc' ? -1 : 1;

  const expenses = await Expense.find(query)
    .sort(sortOptions)
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit))
    .populate('category', 'name color icon')
    .populate('tags', 'name color')
    .lean();

  // Get total count for pagination
  const total = await Expense.countDocuments(query);

  // Calculate total amount for filtered expenses
  const totalAmount = await Expense.aggregate([
    { $match: query },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  res.json({
    expenses,
    pagination: {
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: Number(page),
      perPage: Number(limit),
    },
    summary: {
      totalAmount: totalAmount[0]?.total || 0,
      count: total,
    },
  });
});

// Create expense
export const createExpense = catchAsync(async (req, res) => {
  const {
    amount,
    description,
    category,
    paymentMethod,
    date,
    tags = [],
  } = req.body;

  // Validate required fields
  if (!amount || !description) {
    throw new ValidationError('Amount and description are required');
  }

  // Validate amount is positive
  if (amount <= 0) {
    throw new ValidationError('Amount must be greater than 0');
  }

  // Validate category exists if provided
  if (category) {
    const categoryExists = await Category.findOne({
      _id: category,
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (!categoryExists) {
      throw new NotFoundError('Category not found');
    }
  }

  // Validate tags exist if provided
  if (tags.length > 0) {
    const validTags = await Tag.find({
      _id: { $in: tags },
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (validTags.length !== tags.length) {
      throw new ValidationError('One or more tags are invalid');
    }
  }

  // Get AI suggested category if no category provided
  const suggestedCategory = category ? null : suggestCategory(description);

  // Create expense
  const expense = await Expense.create({
    user: req.user.id,
    amount,
    description,
    category: category || suggestedCategory,
    suggestedCategory,
    paymentMethod,
    date: date || new Date(),
    tags,
  });

  // Populate references for response
  const populatedExpense = await expense
    .populate('category', 'name color icon')
    .populate('tags', 'name color');

  logger.info(`New expense created: ${expense._id} by user: ${req.user.id}`);

  // Clear relevant caches after successful creation
  await clearExpenseRelatedCaches(req.user.id, { category, tags });

  res.status(201).json(populatedExpense);
});

// Update expense
export const updateExpense = catchAsync(async (req, res) => {
  const { amount, description, category, paymentMethod, date, tags } = req.body;
  const expenseId = req.params.id;

  // Find expense
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  // Check ownership
  if (expense.user.toString() !== req.user.id) {
    throw new ForbiddenError('Not authorized to update this expense');
  }

  // Validate amount if provided
  if (amount !== undefined) {
    if (amount <= 0) {
      throw new ValidationError('Amount must be greater than 0');
    }
  }

  // Validate category if provided
  if (category) {
    const categoryExists = await Category.findOne({
      _id: category,
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (!categoryExists) {
      throw new NotFoundError('Category not found');
    }
  }

  // Validate tags if provided
  if (tags && tags.length > 0) {
    const validTags = await Tag.find({
      _id: { $in: tags },
      $or: [{ user: req.user.id }, { isGlobal: true }],
    });
    if (validTags.length !== tags.length) {
      throw new ValidationError('One or more tags are invalid');
    }
  }

  // Update the expense
  const updatedExpense = await Expense.findByIdAndUpdate(
    expenseId,
    {
      amount,
      description,
      category,
      paymentMethod,
      date,
      tags,
      updatedAt: new Date(),
    },
    {
      new: true,
      runValidators: true,
    }
  )
    .populate('category', 'name color icon')
    .populate('tags', 'name color');

  // Clear caches after successful update
  await clearExpenseRelatedCaches(req.user.id, { category, tags });

  logger.info(`Expense updated: ${expenseId} by user: ${req.user.id}`);

  res.json(updatedExpense);
});

// Delete expense
export const deleteExpense = catchAsync(async (req, res) => {
  const expenseId = req.params.id;

  // Find expense
  const expense = await Expense.findById(expenseId);
  if (!expense) {
    throw new NotFoundError('Expense not found');
  }

  // Check ownership
  if (expense.user.toString() !== req.user.id) {
    throw new ForbiddenError('Not authorized to delete this expense');
  }

  // Get category and tags before deletion for cache clearing
  const expenseData = {
    category: expense.category,
    tags: expense.tags,
  };

  await expense.deleteOne();

  // Clear caches after successful deletion
  await clearExpenseRelatedCaches(req.user.id, {
    category: expenseData.category,
    tags: expenseData.tags,
  });

  logger.info(`Expense deleted: ${expenseId} by user: ${req.user.id}`);

  res.json({
    id: expenseId,
    message: 'Expense deleted successfully',
  });
});

// Get expense statistics
export const getExpenseStats = catchAsync(async (req, res) => {
  const {
    startDate = new Date(new Date().getFullYear(), 0, 1), // Default to start of current year
    endDate = new Date(),
    groupBy = 'month', // 'day', 'month', 'year', 'category', 'paymentMethod'
  } = req.query;

  const matchStage = {
    $match: {
      user: req.user.id,
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      },
    },
  };

  let groupStage;
  switch (groupBy) {
    case 'day':
      groupStage = {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
        },
      };
      break;
    case 'month':
      groupStage = {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
          },
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
        },
      };
      break;
    case 'category':
      groupStage = {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
        },
      };
      break;
    case 'paymentMethod':
      groupStage = {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
        },
      };
      break;
    default:
      groupStage = {
        $group: {
          _id: { $year: '$date' },
          count: { $sum: 1 },
          total: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
        },
      };
  }

  const stats = await Expense.aggregate([
    matchStage,
    groupStage,
    { $sort: { _id: 1 } },
  ]);

  // If grouping by category, populate category details
  if (groupBy === 'category') {
    const categoryIds = stats.map((stat) => stat._id).filter((id) => id);
    const categories = await Category.find(
      { _id: { $in: categoryIds } },
      'name color icon'
    );
    const categoryMap = new Map(
      categories.map((cat) => [cat._id.toString(), cat])
    );

    stats.forEach((stat) => {
      if (stat._id) {
        const category = categoryMap.get(stat._id.toString());
        if (category) {
          stat.category = {
            id: category._id,
            name: category.name,
            color: category.color,
            icon: category.icon,
          };
        }
      }
    });
  }

  // Calculate overall summary
  const summary = {
    totalCount: stats.reduce((sum, stat) => sum + stat.count, 0),
    totalAmount: stats.reduce((sum, stat) => sum + stat.total, 0),
    avgAmount:
      stats.reduce((sum, stat) => sum + stat.avgAmount, 0) / stats.length,
  };

  res.json({
    stats,
    summary,
    period: {
      startDate,
      endDate,
      groupBy,
    },
  });
});
