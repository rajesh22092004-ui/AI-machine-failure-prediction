import Website from '../models/Website.js';
import MonitoringLog from '../models/MonitoringLog.js';
import FailureEvent from '../models/FailureEvent.js';
import { checkWebsite } from '../services/monitorService.js';
import { analyzeWebsite } from '../services/predictionService.js';

// @desc    Get live monitoring status and latest telemetry
// @route   GET /api/monitor/:websiteId
// @access  Private
const getLiveStatus = async (req, res, next) => {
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

    const [latestLog, activeIncident] = await Promise.all([
      MonitoringLog.findOne({ websiteId: website._id }).sort({ checkedAt: -1 }),
      FailureEvent.findOne({ websiteId: website._id, incidentStatus: 'ongoing' }),
    ]);

    res.status(200).json({
      success: true,
      website,
      latestLog,
      activeIncident,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger an immediate on-demand health check
// @route   POST /api/monitor/:websiteId/check
// @access  Private
const triggerCheck = async (req, res, next) => {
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

    const io = req.app.get('io');
    const result = await checkWebsite(website, io);

    // Refresh AI failure risk synchronously so UI immediately shows updated prediction
    try {
      await analyzeWebsite(website._id, req.user.id);
    } catch (aiErr) {
      console.warn(`[Auto-AI Refresh Warning] ${website.name}: ${aiErr.message}`);
    }

    res.status(200).json({
      success: true,
      message: 'Immediate health check completed',
      result: {
        isOnline: result.isOnline,
        statusCategory: result.statusCategory,
        statusCode: result.statusCode,
        responseTime: result.responseTime,
        errorType: result.errorType,
        errorMessage: result.errorMessage,
        checkedAt: result.log.checkedAt,
        uptime24h: result.lifecycle.uptime24h,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Pause monitoring for a website
// @route   PATCH /api/monitor/:websiteId/pause
// @access  Private
const pauseMonitoring = async (req, res, next) => {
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

    website.isActive = false;
    website.currentStatus = 'paused';
    await website.save();

    res.status(200).json({
      success: true,
      message: `Monitoring paused for ${website.name}`,
      website,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Resume monitoring for a website
// @route   PATCH /api/monitor/:websiteId/resume
// @access  Private
const resumeMonitoring = async (req, res, next) => {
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

    website.isActive = true;
    if (website.currentStatus === 'paused') {
      website.currentStatus = 'unknown';
    }
    await website.save();

    res.status(200).json({
      success: true,
      message: `Monitoring resumed for ${website.name}`,
      website,
    });
  } catch (error) {
    next(error);
  }
};

export {
  getLiveStatus,
  triggerCheck,
  pauseMonitoring,
  resumeMonitoring,
};
export default {
  getLiveStatus,
  triggerCheck,
  pauseMonitoring,
  resumeMonitoring,
};
