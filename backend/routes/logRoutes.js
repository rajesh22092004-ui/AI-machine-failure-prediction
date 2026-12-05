import express from 'express';
import {
  getLogs,
  getLogsByWebsite,
  getLogHistory,
} from '../controllers/logController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getLogs);
router.get('/:websiteId', getLogsByWebsite);
router.get('/:websiteId/history', getLogHistory);

export default router;
