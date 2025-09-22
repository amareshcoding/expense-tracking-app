import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () {
        return !this.isGlobal; // User is required only for non-global categories
      },
    },
    color: {
      type: String,
      default: '#000000',
    },
    icon: {
      type: String,
      default: 'default',
    },
    isGlobal: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false, // Disable __v field
  }
);

// Compound index for uniqueness based on name and user/global status
categorySchema.index(
  {
    name: 1,
    isGlobal: 1,
    user: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      $or: [{ isGlobal: true }, { isGlobal: false, user: { $exists: true } }],
    },
  }
);

const Category = mongoose.model('Category', categorySchema);

export default Category;
