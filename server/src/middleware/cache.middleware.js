import { getCache, setCache } from '../helper/cache.js';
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
      if (req.method !== 'GET' || !req.user) {
        logger.debug('Cache skip: Non-GET request or unauthenticated user');
        return next();
      }

      // Generate a more specific cache key including user and query params
      const queryString = Object.entries(req.query)
        .sort()
        .map(([key, value]) => `${key}=${value}`)
        .join('&');

      // Create cache key that includes user ID and query parameters
      const cacheKey = `${prefix}:user:${req.user.id}:${req.path}${
        queryString ? ':' + queryString : ''
      }`;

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
