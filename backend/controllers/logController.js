import MonitoringLog from '../models/MonitoringLog.js';
import Website from '../models/Website.js';

// @desc    Get user's monitoring logs with filters, date ranges & pagination
// @route   GET /api/logs
// @access  Private
const getLogs = async (req, res, next) => {
  try {
    const { websiteId, status, errorType, timeRange, page = 1, limit = 50 } = req.query;

    const query = { userId: req.user.id };

    if (websiteId) {
      query.websiteId = websiteId;
    }

    if (status && status !== 'all') {
      if (status === 'online') query.isOnline = true;
      if (status === 'offline') query.isOnline = false;
      if (status === 'slow') query.statusCategory = 'slow';
      if (status === 'degraded') query.statusCategory = 'degraded';
    }

    if (errorType && errorType !== 'all') {
      query.errorType = errorType;
    }

    if (timeRange) {
      const now = new Date();
      if (timeRange === '24h') {
        query.checkedAt = { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
      } else if (timeRange === '7d') {
        query.checkedAt = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
      } else if (timeRange === '30d') {
        query.checkedAt = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
      }
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      MonitoringLog.find(query).sort({ checkedAt: -1 }).skip(skip).limit(limitNum),
      MonitoringLog.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logs for a specific website
// @route   GET /api/logs/:websiteId
// @access  Private
const getLogsByWebsite = async (req, res, next) => {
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

    const { limit = 100 } = req.query;
    const logs = await MonitoringLog.find({ websiteId: website._id })
      .sort({ checkedAt: -1 })
      .limit(parseInt(limit, 10) || 100);

    res.status(200).json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get historical aggregated latency data points for charts
// @route   GET /api/logs/:websiteId/history
// @access  Private
const getLogHistory = async (req, res, next) => {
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

    const { hours = 24 } = req.query;
    const since = new Date(Date.now() - parseInt(hours, 10) * 60 * 60 * 1000);

    const logs = await MonitoringLog.find({
      websiteId: website._id,
      checkedAt: { $gte: since },
    })
      .sort({ checkedAt: 1 })
      .select('statusCode responseTime isOnline statusCategory checkedAt');

    res.status(200).json({
      success: true,
      count: logs.length,
      history: logs,
    });
  } catch (error) {
    next(error);
  }
};

export {
  getLogs,
  getLogsByWebsite,
  getLogHistory,
};
export default {
  getLogs,
  getLogsByWebsite,
  getLogHistory,
};
