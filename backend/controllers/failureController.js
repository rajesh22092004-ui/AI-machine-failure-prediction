import FailureEvent from '../models/FailureEvent.js';
import Website from '../models/Website.js';

// @desc    Get all failure incidents for logged in user
// @route   GET /api/failures
// @access  Private
const getFailures = async (req, res, next) => {
  try {
    const { status, errorType, websiteId, page = 1, limit = 50 } = req.query;

    const query = { userId: req.user.id };

    if (websiteId) {
      query.websiteId = websiteId;
    }

    if (status && status !== 'all') {
      query.incidentStatus = status;
    }

    if (errorType && errorType !== 'all') {
      query.errorType = errorType;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [failures, total] = await Promise.all([
      FailureEvent.find(query)
        .populate('websiteId', 'name url currentStatus lastSuccessfulCheckAt lastResponseTime')
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      FailureEvent.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: failures.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      failures,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get failure incidents for a specific website
// @route   GET /api/failures/:websiteId
// @access  Private
const getFailuresByWebsite = async (req, res, next) => {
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

    const failures = await FailureEvent.find({ websiteId: website._id }).sort({ startedAt: -1 });

    res.status(200).json({
      success: true,
      count: failures.length,
      failures,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical incident stats and recovery duration metrics
// @route   GET /api/failures/:websiteId/history
// @access  Private
const getFailureHistory = async (req, res, next) => {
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

    const failures = await FailureEvent.find({ websiteId: website._id }).sort({ startedAt: -1 });

    const totalIncidents = failures.length;
    const resolvedIncidents = failures.filter((f) => f.incidentStatus === 'resolved');
    const totalDowntimeSeconds = resolvedIncidents.reduce((acc, curr) => acc + (curr.duration || 0), 0);
    const averageResolutionTimeSeconds =
      resolvedIncidents.length > 0 ? Math.round(totalDowntimeSeconds / resolvedIncidents.length) : 0;

    res.status(200).json({
      success: true,
      totalIncidents,
      resolvedCount: resolvedIncidents.length,
      activeCount: totalIncidents - resolvedIncidents.length,
      totalDowntimeSeconds,
      averageResolutionTimeSeconds,
      recentIncidents: failures.slice(0, 10),
    });
  } catch (error) {
    next(error);
  }
};

export {
  getFailures,
  getFailuresByWebsite,
  getFailureHistory,
};
export default {
  getFailures,
  getFailuresByWebsite,
  getFailureHistory,
};
