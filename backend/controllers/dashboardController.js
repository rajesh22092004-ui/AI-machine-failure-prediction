import Website from '../models/Website.js';
import MonitoringLog from '../models/MonitoringLog.js';
import FailureEvent from '../models/FailureEvent.js';
import Prediction from '../models/Prediction.js';

// @desc    Get top-level KPI metrics summary for dashboard overview cards
// @route   GET /api/dashboard/summary
// @access  Private
const getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const websites = await Website.find({ userId });
    const totalWebsites = websites.length;

    let onlineWebsites = 0;
    let offlineWebsites = 0;
    let slowWebsites = 0;
    let highRiskWebsites = 0;
    let totalResponseTime = 0;
    let countedResponseTimes = 0;
    let totalUptime = 0;

    for (const site of websites) {
      if (site.isActive) {
        if (site.currentStatus === 'online') onlineWebsites++;
        else if (site.currentStatus === 'offline') offlineWebsites++;
        else if (site.currentStatus === 'slow' || site.currentStatus === 'degraded') slowWebsites++;
      }
      if (site.failureRisk === 'High') {
        highRiskWebsites++;
      }
      if (site.lastResponseTime) {
        totalResponseTime += site.lastResponseTime;
        countedResponseTimes++;
      }
      totalUptime += site.uptimePercentage ?? 100;
    }

    const averageResponseTime =
      countedResponseTimes > 0 ? Math.round(totalResponseTime / countedResponseTimes) : 0;
    const overallUptime =
      totalWebsites > 0 ? parseFloat((totalUptime / totalWebsites).toFixed(2)) : 100;

    const totalFailureIncidents = await FailureEvent.countDocuments({ userId });

    res.status(200).json({
      success: true,
      summary: {
        totalWebsites,
        onlineWebsites,
        offlineWebsites,
        slowWebsites,
        highRiskWebsites,
        averageResponseTime,
        overallUptime,
        totalFailureIncidents,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get aggregated telemetry metrics for dashboard charts
// @route   GET /api/dashboard/analytics
// @access  Private
const getDashboardAnalytics = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { timeRange = '24h' } = req.query;

    const now = new Date();
    let hours = 24;
    if (timeRange === '7d') hours = 7 * 24;
    if (timeRange === '30d') hours = 30 * 24;

    const since = new Date(now.getTime() - hours * 60 * 60 * 1000);

    // 1. Fetch websites for status & risk distributions
    const websites = await Website.find({ userId });

    const statusCounts = { online: 0, offline: 0, slow: 0, degraded: 0, paused: 0, unknown: 0 };
    const riskCounts = { Low: 0, Medium: 0, High: 0, Unknown: 0 };

    for (const w of websites) {
      if (!w.isActive) {
        statusCounts.paused++;
      } else {
        statusCounts[w.currentStatus || 'unknown'] = (statusCounts[w.currentStatus || 'unknown'] || 0) + 1;
      }
      riskCounts[w.failureRisk || 'Unknown'] = (riskCounts[w.failureRisk || 'Unknown'] || 0) + 1;
    }

    const statusDistribution = Object.keys(statusCounts).map((k) => ({
      name: k.charAt(0).toUpperCase() + k.slice(1),
      value: statusCounts[k],
    }));

    const riskDistribution = [
      { name: 'Low Risk', value: riskCounts.Low, fill: '#10b981' },
      { name: 'Medium Risk', value: riskCounts.Medium, fill: '#f59e0b' },
      { name: 'High Risk', value: riskCounts.High, fill: '#ef4444' },
      { name: 'Untested', value: riskCounts.Unknown, fill: '#64748b' },
    ];

    // 2. Fetch logs for latency time-series chart
    const logs = await MonitoringLog.find({
      userId,
      checkedAt: { $gte: since },
    })
      .sort({ checkedAt: 1 })
      .select('responseTime statusCode isOnline errorType checkedAt');

    // Aggregate into 12-24 time buckets for clean line chart rendering
    const bucketMap = {};
    const errorCountMap = {
      HTTP_ERROR: 0,
      TIMEOUT: 0,
      DNS_ERROR: 0,
      SSL_ERROR: 0,
      CONNECTION_REFUSED: 0,
      SLOW_RESPONSE: 0,
    };

    logs.forEach((log) => {
      // Group by hour or 10-min slot
      const d = new Date(log.checkedAt);
      const timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (!bucketMap[timeLabel]) {
        bucketMap[timeLabel] = { count: 0, totalMs: 0, failures: 0 };
      }
      bucketMap[timeLabel].count += 1;
      bucketMap[timeLabel].totalMs += log.responseTime;
      if (!log.isOnline) bucketMap[timeLabel].failures += 1;

      if (log.errorType && errorCountMap[log.errorType] !== undefined) {
        errorCountMap[log.errorType] += 1;
      }
    });

    const latencyTrend = Object.keys(bucketMap).map((time) => ({
      time,
      latency: Math.round(bucketMap[time].totalMs / bucketMap[time].count),
      failures: bucketMap[time].failures,
    }));

    const errorFrequency = Object.keys(errorCountMap).map((type) => ({
      type: type.replace('_', ' '),
      count: errorCountMap[type],
    }));

    // 3. Failure trend over recent days
    const failures = await FailureEvent.find({
      userId,
      startedAt: { $gte: since },
    }).sort({ startedAt: 1 });

    const failureTrendMap = {};
    failures.forEach((f) => {
      const day = new Date(f.startedAt).toLocaleDateString([], { month: 'short', day: 'numeric' });
      failureTrendMap[day] = (failureTrendMap[day] || 0) + 1;
    });

    const failureTrend = Object.keys(failureTrendMap).map((date) => ({
      date,
      incidents: failureTrendMap[date],
    }));

    res.status(200).json({
      success: true,
      analytics: {
        latencyTrend,
        statusDistribution,
        riskDistribution,
        errorFrequency,
        failureTrend,
        totalLogsAnalyzed: logs.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get website status table data for fast dashboard rendering
// @route   GET /api/dashboard/website-status
// @access  Private
const getWebsiteStatusList = async (req, res, next) => {
  try {
    const websites = await Website.find({ userId: req.user.id })
      .select('name url currentStatus lastResponseTime uptimePercentage failureRisk failureProbability lastCheckedAt isActive lastStatusCode')
      .sort({ lastCheckedAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      websites,
    });
  } catch (error) {
    next(error);
  }
};

export {
  getDashboardSummary,
  getDashboardAnalytics,
  getWebsiteStatusList,
};
export default {
  getDashboardSummary,
  getDashboardAnalytics,
  getWebsiteStatusList,
};
