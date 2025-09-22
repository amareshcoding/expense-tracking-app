import Redis from 'ioredis';
import logger from '../helper/logger.js';
import { CONSTS } from '../helper/consts.js';

// Create Redis client
export const redisClient = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000); // Exponential backoff
    return delay;
  },
});

redisClient.on('error', (err) => {
  logger.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  logger.info('RedisDB Connected Successfully!');
});

// Function to check Redis connection
export const checkRedisConnection = () => {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Redis connection timeout'));
    }, 5000);

    redisClient
      .ping()
      .then(() => {
        clearTimeout(timeout);
        resolve();
      })
      .catch((err) => {
        clearTimeout(timeout);
        reject(err);
      });
  });
};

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
 * Delete cache by pattern
 * @param {string} pattern Pattern to match keys
 */
export const deleteCacheByPattern = async (pattern) => {
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
      logger.debug(`Deleted cache keys matching pattern: ${pattern}`);
    }
  } catch (error) {
    logger.error('Redis Delete Pattern Error:', error);
  }
};

export default redisClient;
