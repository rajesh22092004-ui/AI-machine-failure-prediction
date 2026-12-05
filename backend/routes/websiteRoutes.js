import express from 'express';
import {
  createWebsite,
  getWebsites,
  getWebsiteById,
  updateWebsite,
  deleteWebsite,
} from '../controllers/websiteController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // All website operations require authenticated user

router.route('/')
  .post(createWebsite)
  .get(getWebsites);

router.route('/:id')
  .get(getWebsiteById)
  .put(updateWebsite)
  .delete(deleteWebsite);

export default router;
