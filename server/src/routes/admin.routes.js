import express from 'express';
import { flushCache } from '../controllers/admin.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// Admin-only routes
router.post('/flush-cache', protect, flushCache);

export default router;
