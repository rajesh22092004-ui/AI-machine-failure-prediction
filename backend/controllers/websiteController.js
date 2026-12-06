import Website from '../models/Website.js';
import MonitoringLog from '../models/MonitoringLog.js';
import FailureEvent from '../models/FailureEvent.js';
import Prediction from '../models/Prediction.js';
import { validateUrlSafety } from '../utils/validateUrl.js';
import { checkWebsite } from '../services/monitorService.js';
import { analyzeWebsite } from '../services/predictionService.js';

// @desc    Register a new website for monitoring
// @route   POST /api/websites
// @access  Private
const createWebsite = async (req, res, next) => {
  try {
    const { name, url, description, monitoringInterval } = req.body;

    if (!name || !url) {
      return res.status(400).json({
        success: false,
        message: 'Website name and URL are required',
      });
    }

    // SSRF and public URL validation
    const validation = await validateUrlSafety(url);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    // Normalize URL
    const normalizedUrl = validation.normalizedUrl;

    // Check if user already monitors this URL
    const existing = await Website.findOne({
      userId: req.user.id,
      url: normalizedUrl,
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You are already monitoring this website URL',
      });
    }

    const website = await Website.create({
      userId: req.user.id,
      name: name.trim(),
      url: normalizedUrl,
      description: description ? description.trim() : '',
      monitoringInterval: monitoringInterval ? parseInt(monitoringInterval, 10) : 60,
      currentStatus: 'unknown',
    });

    // Run initial health check and initial AI assessment immediately in the background
    checkWebsite(website, req.app.get('io'))
      .then(() => analyzeWebsite(website._id, req.user.id))
      .catch((err) => {
        console.warn(`[Initial Check Warning] ${website.name}: ${err.message}`);
      });

    res.status(201).json({
      success: true,
      message: 'Website registered for monitoring successfully',
      website,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered websites for logged in user (with search, filter, sort & pagination)
// @route   GET /api/websites
// @access  Private
const getWebsites = async (req, res, next) => {
  try {
    const { search, status, risk, sort, page = 1, limit = 50 } = req.query;

    const query = { userId: req.user.id };

    // Search by name or URL
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { url: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by current status
    if (status && status !== 'all') {
      if (status === 'paused') {
        query.isActive = false;
      } else {
        query.currentStatus = status;
        query.isActive = true;
      }
    }

    // Filter by AI risk level
    if (risk && risk !== 'all') {
      query.failureRisk = risk;
    }

    // Sorting options
    let sortOptions = { createdAt: -1 };
    if (sort === 'name_asc') sortOptions = { name: 1 };
    else if (sort === 'name_desc') sortOptions = { name: -1 };
    else if (sort === 'response_time') sortOptions = { lastResponseTime: 1 };
    else if (sort === 'uptime') sortOptions = { uptimePercentage: -1 };
    else if (sort === 'last_checked') sortOptions = { lastCheckedAt: -1 };
    else if (sort === 'risk') sortOptions = { failureProbability: -1 };

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [websites, total] = await Promise.all([
      Website.find(query).sort(sortOptions).skip(skip).limit(limitNum),
      Website.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: websites.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      websites,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single website details
// @route   GET /api/websites/:id
// @access  Private
const getWebsiteById = async (req, res, next) => {
  try {
    const website = await Website.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!website) {
      return res.status(404).json({
        success: false,
        message: 'Website not found or unauthorized',
      });
    }

    res.status(200).json({
      success: true,
      website,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update website details
// @route   PUT /api/websites/:id
// @access  Private
const updateWebsite = async (req, res, next) => {
  try {
    const { name, url, description, monitoringInterval, isActive } = req.body;

    const website = await Website.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!website) {
      return res.status(404).json({
        success: false,
        message: 'Website not found or unauthorized',
      });
    }

    if (name) website.name = name.trim();
    if (description !== undefined) website.description = description.trim();
    if (monitoringInterval !== undefined) {
      website.monitoringInterval = parseInt(monitoringInterval, 10);
    }
    if (isActive !== undefined) {
      website.isActive = Boolean(isActive);
      if (!website.isActive) {
        website.currentStatus = 'paused';
      } else if (website.currentStatus === 'paused') {
        website.currentStatus = 'unknown';
      }
    }

    // If URL is changed, perform SSRF validation
    if (url && url !== website.url) {
      const validation = await validateUrlSafety(url);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          message: validation.message,
        });
      }

      // Check duplicate
      const duplicate = await Website.findOne({
        _id: { $ne: website._id },
        userId: req.user.id,
        url: validation.normalizedUrl,
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: 'Another website with this URL already exists in your account',
        });
      }

      website.url = validation.normalizedUrl;
      website.currentStatus = 'unknown';
    }

    await website.save();

    res.status(200).json({
      success: true,
      message: 'Website updated successfully',
      website,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a monitored website
// @route   DELETE /api/websites/:id
// @access  Private
const deleteWebsite = async (req, res, next) => {
  try {
    const website = await Website.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!website) {
      return res.status(404).json({
        success: false,
        message: 'Website not found or unauthorized',
      });
    }

    // Cascade delete any logs, failure events, and predictions
    try {
      await Promise.all([
        MonitoringLog.deleteMany({ websiteId: website._id }),
        FailureEvent.deleteMany({ websiteId: website._id }),
        Prediction.deleteMany({ websiteId: website._id }),
      ]);
    } catch {
      // Cascade delete is best-effort
    }

    res.status(200).json({
      success: true,
      message: `Website '${website.name}' and all associated monitoring data deleted`,
      websiteId: website._id,
    });
  } catch (error) {
    next(error);
  }
};

export {
  createWebsite,
  getWebsites,
  getWebsiteById,
  updateWebsite,
  deleteWebsite,
};
export default {
  createWebsite,
  getWebsites,
  getWebsiteById,
  updateWebsite,
  deleteWebsite,
};
