import redisClient from '../config/redis.js';
import logger from './logger.js';

/**
 * Get data from cache
 * @param {string} key Cache key
 * @returns {Promise<any>} Cached data or null
 */
export const getCache = async (key) => {
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    logger.error('Redis Get Error:', error);
    return null;
  }
};

/**
 * Set data in cache
 * @param {string} key Cache key
 * @param {any} data Data to cache
 * @param {number} expiration Expiration in seconds
 */
export const setCache = async (
  key,
  data,
  expiration = CONSTS.REDIS.DEFAULT_EXPIRATION
) => {
  try {
    await redisClient.setex(key, expiration, JSON.stringify(data));
  } catch (error) {
    logger.error('Redis Set Error:', error);
  }
};

/**
 * Delete cache by key
 * @param {string} key Cache key
 */
export const deleteCache = async (key) => {
  try {
    await redisClient.del(key);
  } catch (error) {
    logger.error('Redis Delete Error:', error);
  }
};

/**
 * Delete cache by pattern using SCAN for better performance
 * @param {string} pattern Pattern to match keys (e.g., "expenses:user:123*")
 * @returns {Promise<number>} Number of keys deleted
 */
export const deleteCacheByPattern = async (pattern) => {
  try {
    const stream = redisClient.scanStream({
      match: pattern,
      count: 100, // Process in batches for better performance
    });

    let deletedCount = 0;
    const pipeline = redisClient.pipeline();

    return new Promise((resolve, reject) => {
      stream.on('data', (keys) => {
        if (keys.length) {
          deletedCount += keys.length;
          keys.forEach((key) => {
            pipeline.del(key);
          });
        }
      });

      stream.on('end', async () => {
        try {
          await pipeline.exec();
          logger.debug(
            `Deleted ${deletedCount} cache keys matching pattern: ${pattern}`
          );
          resolve(deletedCount);
        } catch (error) {
          logger.error(
            `Error executing pipeline for pattern ${pattern}:`,
            error
          );
          reject(error);
        }
      });

      stream.on('error', (error) => {
        logger.error(`Error scanning keys with pattern ${pattern}:`, error);
        reject(error);
      });
    });
  } catch (error) {
    logger.error('Redis Delete Pattern Error:', error);
    return 0;
  }
};

/**
 * Clear caches related to expenses and their associated resources
 * @param {string} userId - The user ID
 * @param {Object} options - Options for cache clearing
 * @param {string} [options.category] - Category ID if category-related caches need clearing
 * @param {Array} [options.tags] - Array of tag IDs if tag-related caches need clearing
 * @returns {Promise<void>}
 */
export const clearExpenseRelatedCaches = async (userId, options = {}) => {
  try {
    const { category, tags } = options;

    // Always clear expense caches for the user
    await deleteCacheByPattern(`expenses:${userId}*`);

    // Clear category caches if category is involved
    if (category) {
      await deleteCacheByPattern(`categories:${userId}*`);
    }

    // Clear tag caches if tags are involved
    if (tags && (Array.isArray(tags) ? tags.length > 0 : true)) {
      await deleteCacheByPattern(`tags:${userId}*`);
    }

    logger.debug(`Cleared caches for user ${userId}`, {
      category: !!category,
      tags: !!tags,
    });
  } catch (error) {
    logger.error('Cache clearing error:', error);
    // Don't throw the error as cache clearing is not critical
  }
};
