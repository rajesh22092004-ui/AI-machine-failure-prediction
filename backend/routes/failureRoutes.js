import express from 'express';
import {
  getFailures,
  getFailuresByWebsite,
  getFailureHistory,
} from '../controllers/failureController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getFailures);
router.get('/:websiteId', getFailuresByWebsite);
router.get('/:websiteId/history', getFailureHistory);

export default router;
