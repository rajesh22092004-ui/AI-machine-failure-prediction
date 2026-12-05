import express from 'express';
import {
  getPredictions,
  getPredictionsByWebsite,
  triggerAnalysis,
} from '../controllers/predictionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getPredictions);
router.get('/:websiteId', getPredictionsByWebsite);
router.post('/:websiteId/analyze', triggerAnalysis);

export default router;
