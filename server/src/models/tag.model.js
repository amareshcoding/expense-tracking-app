import mongoose from 'mongoose';

const tagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    color: {
      type: String,
      default: '#000000',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Ensure uniqueness of tag names per user
tagSchema.index({ name: 1, user: 1 }, { unique: true });

const Tag = mongoose.model('Tag', tagSchema);

export default Tag;
