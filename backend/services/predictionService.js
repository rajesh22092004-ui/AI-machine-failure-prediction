import axios from 'axios';
import Prediction from '../models/Prediction.js';
import MonitoringLog from '../models/MonitoringLog.js';
import Website from '../models/Website.js';
import { checkWebsite } from './monitorService.js';

const LIVE_AI_URL = 'https://ai-machine-failure-prediction-1.onrender.com';
const isProdOrHosted = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
const envAiUrl = (process.env.AI_SERVICE_URL || '').trim();
const isLocalAiUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envAiUrl);

const AI_SERVICE_URL = (
  isProdOrHosted && isLocalAiUrl
    ? LIVE_AI_URL
    : (envAiUrl || (isProdOrHosted ? LIVE_AI_URL : 'http://localhost:8000'))
).replace(/\/+$/, '');

/**
 * Triggers failure prediction analysis for a given website.
 * @param {string} websiteId
 * @param {string} userId
 */
const analyzeWebsite = async (websiteId, userId) => {
  const website = await Website.findOne({ _id: websiteId, userId });
  if (!website) {
    throw new Error('Website not found or unauthorized');
  }

  // Fetch recent 30 checks sorted chronologically
  let recentLogs = await MonitoringLog.find({ websiteId: website._id })
    .sort({ checkedAt: -1 })
    .limit(30);

  // If no checks exist yet, run an immediate probe so AI has live telemetry
  if (recentLogs.length === 0) {
    try {
      await checkWebsite(website);
      recentLogs = await MonitoringLog.find({ websiteId: website._id })
        .sort({ checkedAt: -1 })
        .limit(30);
    } catch (probeErr) {
      console.warn(`[Pre-AI Probe Warning] ${website.name}: ${probeErr.message}`);
    }
  }

  const chronologicalLogs = recentLogs.reverse().map((log) => ({
    timestamp: log.checkedAt ? log.checkedAt.toISOString() : new Date().toISOString(),
    responseTime: log.responseTime || 0,
    statusCode: log.statusCode,
    isOnline: log.isOnline,
    errorType: log.errorType,
  }));

  let aiResult = null;

  try {
    // Call Python FastAPI AI Service
    const response = await axios.post(
      `${AI_SERVICE_URL}/api/ai/predict`,
      {
        websiteId: website._id.toString(),
        url: website.url,
        recentLogs: chronologicalLogs,
      },
      { timeout: 45000, proxy: false }
    );
    aiResult = response.data;
  } catch (aiErr) {
    console.warn(`[AI Service Warning] Python AI service unreachable at ${AI_SERVICE_URL}: ${aiErr.message}. Executing resilient fallback analysis.`);

    // Heuristic fallback if Python service is starting or offline
    const total = chronologicalLogs.length;
    if (total === 0) {
      aiResult = {
        websiteId: website._id.toString(),
        failureProbability: 0.0,
        riskLevel: 'Low',
        predictionWindow: 'Next 15 minutes',
        contributingFactors: ['No monitoring checks recorded yet'],
        recommendation: 'Run a health check or wait for the automated monitoring cycle.',
        modelVersion: 'v1.0.0-heuristic-fallback',
        isAnomaly: false,
        anomalyScore: 0.0,
        insufficientData: true,
      };
    } else {
      const failed = chronologicalLogs.filter((l) => !l.isOnline).length;
      const failRatio = failed / total;
      const avgLat = chronologicalLogs.reduce((acc, curr) => acc + curr.responseTime, 0) / total;

      let proba = Math.min(0.95, failRatio * 0.85 + (avgLat > 5000 ? 0.65 : avgLat > 3000 ? 0.45 : avgLat > 1500 ? 0.15 : 0.02));
      if (failRatio >= 0.5) proba = Math.max(proba, 0.75);
      proba = Math.round(proba * 100) / 100;
      const riskLevel = proba > 0.6 ? 'High' : proba > 0.3 ? 'Medium' : 'Low';

      const factors = [];
      if (failed > 0) factors.push(`Recorded ${failed} recent failed check(s)`);
      if (avgLat > 3000) factors.push(`Elevated average response time of ${Math.round(avgLat)}ms`);
      if (total < 3) factors.push(`Early assessment from ${total} check(s)`);
      if (factors.length === 0) factors.push('Response time and error rates within standard tolerances');

      aiResult = {
        websiteId: website._id.toString(),
        failureProbability: proba,
        riskLevel,
        predictionWindow: 'Next 15 minutes',
        contributingFactors: factors,
        recommendation:
          riskLevel === 'High'
            ? 'Investigate application server resources, upstream gateway, and error rates.'
            : riskLevel === 'Medium'
            ? 'Minor performance degradation detected. Monitor traffic and response latency.'
            : 'Performance metrics stable. No immediate intervention required.',
        modelVersion: 'v1.0.0-heuristic-fallback',
        isAnomaly: avgLat > 3000 || failRatio > 0.25,
        anomalyScore: avgLat > 3000 || failRatio > 0.25 ? 0.18 : 0.0,
        insufficientData: total < 3,
      };
    }
  }

  // Guardrail: Ensure an offline, failing, or severely degraded website never reports Low Risk
  if (chronologicalLogs.length > 0) {
    const latestLog = chronologicalLogs[chronologicalLogs.length - 1];
    const failedCount = chronologicalLogs.filter((l) => !l.isOnline).length;
    const failRatio = failedCount / chronologicalLogs.length;

    if (website.currentStatus === 'offline' || latestLog.isOnline === false || failRatio >= 0.5) {
      aiResult.failureProbability = Math.max(aiResult.failureProbability || 0, 0.85);
      aiResult.riskLevel = 'High';
      aiResult.isAnomaly = true;
      aiResult.anomalyScore = Math.max(aiResult.anomalyScore || 0, 0.2);
      const factors = Array.isArray(aiResult.contributingFactors) ? [...aiResult.contributingFactors] : [];
      if (!factors.some((f) => /offline|failed|error|outage/i.test(f))) {
        factors.unshift(
          latestLog.errorType
            ? `Endpoint is currently offline (${latestLog.errorType})`
            : 'Endpoint is currently unreachable or failing health checks'
        );
      }
      aiResult.contributingFactors = factors;
      if (!aiResult.recommendation || /within optimal|no unusual|stable/i.test(aiResult.recommendation)) {
        aiResult.recommendation =
          'Target endpoint is currently offline or failing checks. Inspect server health, DNS/network connectivity, and error logs immediately.';
      }
    } else if (
      website.currentStatus === 'slow' ||
      website.currentStatus === 'degraded' ||
      (latestLog.responseTime && latestLog.responseTime > 3000)
    ) {
      if ((aiResult.failureProbability || 0) <= 0.3) {
        aiResult.failureProbability = 0.48;
      }
      if (aiResult.riskLevel === 'Low') {
        aiResult.riskLevel = 'Medium';
      }
    }
  }

  // Persist prediction record in MongoDB
  const predictionDoc = await Prediction.create({
    userId,
    websiteId: website._id,
    failureProbability: aiResult.failureProbability,
    riskLevel: aiResult.riskLevel,
    predictionWindow: aiResult.predictionWindow,
    contributingFactors: aiResult.contributingFactors || [],
    recommendation: aiResult.recommendation,
    modelVersion: aiResult.modelVersion,
    isAnomaly: aiResult.isAnomaly || false,
    anomalyScore: aiResult.anomalyScore || 0.0,
    features: aiResult.features || {},
    predictedAt: new Date(),
  });

  // Update website model risk fields
  website.failureRisk = aiResult.riskLevel;
  website.failureProbability = aiResult.failureProbability;
  website.lastAnomalyScore = aiResult.anomalyScore || 0.0;
  await website.save();

  return predictionDoc;
};

export {
  analyzeWebsite,
};
export default {
  analyzeWebsite,
};
