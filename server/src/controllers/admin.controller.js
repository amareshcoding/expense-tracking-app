import { redisClient } from '../config/redis.js';
import { ForbiddenError } from '../errors/app-error.js';
import { catchAsync } from '../errors/catch-async.js';
import logger from '../helper/logger.js';

// Flush all cache
export const flushCache = catchAsync(async (req, res) => {
  // Check if user is admin
  if (!req.user.isAdmin()) {
    throw ForbiddenError('Only admins can flush cache');
  }

  // Flush all keys
  await redisClient.flushall();

  logger.info('Cache flushed by admin:', req.user.email);
  res.json({ message: 'Cache flushed successfully' });
});
