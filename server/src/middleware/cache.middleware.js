import { getCache, setCache } from '../config/redis.js';
import logger from '../helper/logger.js';

/**
 * Cache middleware factory
 * @param {string} prefix Cache key prefix
 * @param {number} expiration Cache expiration in seconds
 * @returns {Function} Express middleware
 */
export const cacheMiddleware = (prefix, expiration) => {
  return async (req, res, next) => {
    try {
      // Skip caching for non-GET requests
      if (req.method !== 'GET') {
        return next();
      }

      // Create cache key from prefix and URL
      const cacheKey = `${prefix}:${req.originalUrl}`;

      // Try to get data from cache
      const cachedData = await getCache(cacheKey);

      if (cachedData) {
        logger.debug('Cache hit:', cacheKey);
        return res.json(cachedData);
      }

      // Store original res.json method
      const originalJson = res.json;

      // Override res.json method to cache the response
      res.json = function (data) {
        // Restore original res.json method
        res.json = originalJson;

        // Cache the response data
        setCache(cacheKey, data, expiration);

        // Send the response
        return res.json(data);
      };

      next();
    } catch (error) {
      logger.error('Cache Middleware Error:', error);
      next();
    }
  };
};
