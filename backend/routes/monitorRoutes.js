import express from 'express';
import {
  getLiveStatus,
  triggerCheck,
  pauseMonitoring,
  resumeMonitoring,
} from '../controllers/monitorController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // All monitoring operations require authentication

router.get('/:websiteId', getLiveStatus);
router.post('/:websiteId/check', triggerCheck);
router.patch('/:websiteId/pause', pauseMonitoring);
router.patch('/:websiteId/resume', resumeMonitoring);

export default router;
