import mongoose from 'mongoose';

const tagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      default: '#2b64a3',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isGlobal: {
      type: Boolean,
      default: false,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () {
        return !this.isGlobal; // User is required only for non-global tags
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound index to ensure uniqueness of tag names per user
tagSchema.index(
  { name: 1, user: 1 },
  {
    unique: true,
    partialFilterExpression: { isGlobal: false },
  }
);

// Separate index for global tags
tagSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: { isGlobal: true },
  }
);

const Tag = mongoose.model('Tag', tagSchema);

export default Tag;
