import FailureEvent from '../models/FailureEvent.js';
import MonitoringLog from '../models/MonitoringLog.js';
import Website from '../models/Website.js';

/**
 * Calculates the uptime percentage for a website over a specific time window.
 * Formula: (successful checks / eligible checks) * 100
 */
const calculateUptime = async (websiteId, hours = 24) => {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const logs = await MonitoringLog.find({
    websiteId,
    checkedAt: { $gte: since },
  }).select('isOnline');

  if (!logs || logs.length === 0) return 100;

  const successful = logs.filter((l) => l.isOnline).length;
  return parseFloat(((successful / logs.length) * 100).toFixed(2));
};

/**
 * Handles failure event grouping and recovery lifecycle.
 * @param {Object} checkResult - Telemetry from monitor check
 * @param {Object} websiteDoc - The Mongoose Website model document
 */
const processFailureLifecycle = async (checkResult, websiteDoc) => {
  const { isOnline, errorType, errorMessage, statusCode, responseTime, statusCategory } = checkResult;

  // Find any active unresolved incident for this website
  let activeIncident = await FailureEvent.findOne({
    websiteId: websiteDoc._id,
    incidentStatus: 'ongoing',
  });

  let incidentEvent = null;
  let eventType = null; // 'NEW_OUTAGE' | 'RECOVERY' | null

  if (!isOnline) {
    if (activeIncident) {
      // Group consecutive failures into the existing incident without duplicating
      activeIncident.consecutiveFailureCount += 1;
      activeIncident.errorMessage = errorMessage;
      activeIncident.statusCode = statusCode;
      activeIncident.errorType = errorType;
      await activeIncident.save();
      incidentEvent = activeIncident;
    } else {
      // Create new incident
      activeIncident = await FailureEvent.create({
        userId: websiteDoc.userId,
        websiteId: websiteDoc._id,
        errorType,
        errorMessage,
        statusCode,
        startedAt: new Date(),
        incidentStatus: 'ongoing',
        consecutiveFailureCount: 1,
      });
      incidentEvent = activeIncident;
      eventType = 'NEW_OUTAGE';
    }
  } else {
    // Website is online. Check if recovering from an active incident
    if (activeIncident) {
      const now = new Date();
      const durationSeconds = Math.max(1, Math.round((now.getTime() - activeIncident.startedAt.getTime()) / 1000));
      activeIncident.recoveredAt = now;
      activeIncident.duration = durationSeconds;
      activeIncident.incidentStatus = 'resolved';
      await activeIncident.save();
      incidentEvent = activeIncident;
      eventType = 'RECOVERY';
    }
  }

  // Calculate rolling 24h uptime
  const uptime24h = await calculateUptime(websiteDoc._id, 24);

  // Update website status fields
  websiteDoc.currentStatus = statusCategory;
  websiteDoc.lastCheckedAt = new Date();
  if (isOnline) {
    websiteDoc.lastSuccessfulCheckAt = new Date();
  }
  websiteDoc.lastStatusCode = statusCode;
  websiteDoc.lastResponseTime = responseTime;
  websiteDoc.lastErrorType = isOnline ? null : errorType;
  websiteDoc.lastErrorMessage = isOnline ? null : errorMessage;
  websiteDoc.uptimePercentage = uptime24h;

  // Immediate risk safeguard so offline/degraded targets never display stale Low/Unknown risk
  if (statusCategory === 'offline') {
    websiteDoc.failureRisk = 'High';
    websiteDoc.failureProbability = Math.max(websiteDoc.failureProbability || 0, 0.85);
  } else if (
    (statusCategory === 'slow' || statusCategory === 'degraded') &&
    (!websiteDoc.failureRisk || websiteDoc.failureRisk === 'Low' || websiteDoc.failureRisk === 'Unknown')
  ) {
    websiteDoc.failureRisk = 'Medium';
    websiteDoc.failureProbability = Math.max(websiteDoc.failureProbability || 0, 0.45);
  }

  await websiteDoc.save();

  return {
    eventType,
    incidentEvent,
    uptime24h,
    currentStatus: statusCategory,
  };
};

export {
  calculateUptime,
  processFailureLifecycle,
};
export default {
  calculateUptime,
  processFailureLifecycle,
};
