import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true, // Add index for better query performance
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Amount cannot be negative'],
    },
    description: {
      type: String,
      trim: true,
      maxLength: [200, 'Description cannot exceed 200 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    tags: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tag',
        required: false,
      },
    ],
    date: {
      type: Date,
      default: Date.now,
      required: true,
      index: true, // Add index for date-based queries
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: {
        values: [
          'cash',
          'credit_card',
          'debit_card',
          'upi',
          'net_banking',
          'other',
        ],
        message: '{VALUE} is not a supported payment method',
      },
    },
    note: {
      type: String,
      trim: true,
      maxLength: [500, 'Note cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Expense = mongoose.model('Expense', expenseSchema);

export default Expense;
