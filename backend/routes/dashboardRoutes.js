import express from 'express';
import {
  getDashboardSummary,
  getDashboardAnalytics,
  getWebsiteStatusList,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/summary', getDashboardSummary);
router.get('/analytics', getDashboardAnalytics);
router.get('/website-status', getWebsiteStatusList);

export default router;
