import axios from 'axios';
import Prediction from '../models/Prediction.js';
import MonitoringLog from '../models/MonitoringLog.js';
import Website from '../models/Website.js';

const getAiServiceUrl = () => {
  const defaultAiUrl =
    process.env.NODE_ENV === 'production'
      ? 'https://ai-machine-failure-prediction-1.onrender.com'
      : 'http://localhost:8000';
  return (process.env.AI_SERVICE_URL || defaultAiUrl).replace(/\/+$/, '');
};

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
  const recentLogs = await MonitoringLog.find({ websiteId: website._id })
    .sort({ checkedAt: -1 })
    .limit(30);

  const chronologicalLogs = recentLogs.reverse().map((log) => ({
    timestamp: log.checkedAt ? log.checkedAt.toISOString() : new Date().toISOString(),
    responseTime: log.responseTime || 0,
    statusCode: log.statusCode,
    isOnline: log.isOnline,
    errorType: log.errorType,
  }));

  let aiResult = null;
  const aiServiceUrl = getAiServiceUrl();

  try {
    // Call Python FastAPI AI Service
    const response = await axios.post(
      `${aiServiceUrl}/api/ai/predict`,
      {
        websiteId: website._id.toString(),
        url: website.url,
        recentLogs: chronologicalLogs,
      },
      { timeout: 45000 }
    );
    aiResult = response.data;
  } catch (aiErr) {
    console.warn(`[AI Service Warning] Python AI service unreachable at ${aiServiceUrl}: ${aiErr.message}. Executing resilient fallback analysis.`);

    // Heuristic fallback if Python service is starting or offline
    const total = chronologicalLogs.length;
    if (total < 3) {
      aiResult = {
        websiteId: website._id.toString(),
        failureProbability: 0.05,
        riskLevel: 'Low',
        predictionWindow: 'Next 15 minutes',
        contributingFactors: ['Telemetry gathering in progress (insufficient historical checks)'],
        recommendation: 'Allow automated monitoring to collect sufficient telemetry baseline.',
        modelVersion: 'v1.0.0-heuristic-fallback',
        isAnomaly: false,
        anomalyScore: 0.0,
        insufficientData: true,
      };
    } else {
      const failed = chronologicalLogs.filter((l) => !l.isOnline).length;
      const failRatio = failed / total;
      const avgLat = chronologicalLogs.reduce((acc, curr) => acc + curr.responseTime, 0) / total;

      let proba = Math.min(0.95, failRatio * 0.7 + (avgLat > 3000 ? 0.35 : avgLat > 1500 ? 0.15 : 0.02));
      proba = Math.round(proba * 100) / 100;
      const riskLevel = proba > 0.6 ? 'High' : proba > 0.3 ? 'Medium' : 'Low';

      const factors = [];
      if (failed > 0) factors.push(`Recorded ${failed} recent failed checks`);
      if (avgLat > 3000) factors.push(`Elevated average response time of ${Math.round(avgLat)}ms`);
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
        isAnomaly: avgLat > 4000 || failRatio > 0.25,
        anomalyScore: avgLat > 4000 ? 0.18 : 0.0,
        insufficientData: false,
      };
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
