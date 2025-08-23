import mongoose from 'mongoose';
import dotenv from 'dotenv';
import logger from '../helper/logger.js';

// Load env vars
dotenv.config();

const removeVersionKey = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB');

    // Remove __v field from all users
    const result = await mongoose.connection.collection('users').updateMany(
      {}, // match all documents
      { $unset: { __v: '' } } // remove __v field
    );

    logger.info(`Updated ${result.modifiedCount} users`);
    logger.info('Successfully removed __v field from existing users');
  } catch (error) {
    logger.error('Error removing version key:', error);
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
};

// Run the migration
removeVersionKey();
