import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/user.model.js';

// Load environment variables
dotenv.config();

async function addRoleField() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all users that don't have a role field
    const usersToUpdate = await User.find({ role: { $exists: false } });

    if (usersToUpdate.length === 0) {
      console.log(
        'No users need to be updated. All users already have a role field.'
      );
      return;
    }

    console.log(`Found ${usersToUpdate.length} users that need to be updated`);

    // Update all users without a role to have the default 'user' role
    const result = await User.updateMany(
      { role: { $exists: false } },
      { $set: { role: 'user' } }
    );

    console.log('Migration completed successfully');
    console.log(`Updated ${result.modifiedCount} users`);
    console.log(`Matched ${result.matchedCount} users`);
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the migration
addRoleField();
