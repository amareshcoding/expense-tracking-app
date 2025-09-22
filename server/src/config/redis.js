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

export default redisClient;
