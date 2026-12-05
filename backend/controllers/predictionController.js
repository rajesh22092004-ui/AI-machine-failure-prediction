import Prediction from '../models/Prediction.js';
import Website from '../models/Website.js';
import { analyzeWebsite } from '../services/predictionService.js';

// @desc    Get all predictions for logged in user
// @route   GET /api/predictions
// @access  Private
const getPredictions = async (req, res, next) => {
  try {
    const { riskLevel, page = 1, limit = 50 } = req.query;

    const query = { userId: req.user.id };
    if (riskLevel && riskLevel !== 'all') {
      query.riskLevel = riskLevel;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [predictions, total] = await Promise.all([
      Prediction.find(query)
        .populate('websiteId', 'name url currentStatus failureRisk failureProbability')
        .sort({ predictedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Prediction.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: predictions.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      predictions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get prediction history for a specific website
// @route   GET /api/predictions/:websiteId
// @access  Private
const getPredictionsByWebsite = async (req, res, next) => {
  try {
    const website = await Website.findOne({
      _id: req.params.websiteId,
      userId: req.user.id,
    });

    if (!website) {
      return res.status(404).json({
        success: false,
        message: 'Website not found or unauthorized',
      });
    }

    const predictions = await Prediction.find({ websiteId: website._id })
      .sort({ predictedAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      count: predictions.length,
      website,
      predictions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger on-demand AI analysis for a website
// @route   POST /api/predictions/:websiteId/analyze
// @access  Private
const triggerAnalysis = async (req, res, next) => {
  try {
    const prediction = await analyzeWebsite(req.params.websiteId, req.user.id);

    res.status(200).json({
      success: true,
      message: 'AI failure prediction analysis completed successfully',
      prediction,
    });
  } catch (error) {
    next(error);
  }
};

export {
  getPredictions,
  getPredictionsByWebsite,
  triggerAnalysis,
};
export default {
  getPredictions,
  getPredictionsByWebsite,
  triggerAnalysis,
};
