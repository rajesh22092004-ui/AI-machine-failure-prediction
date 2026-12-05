import axios from 'axios';
import MonitoringLog from '../models/MonitoringLog.js';
import Website from '../models/Website.js';
import { processFailureLifecycle } from './failureDetectionService.js';

/**
 * Maps HTTP status codes to detailed user-friendly explanations.
 */
const getStatusExplanation = (code) => {
  const map = {
    400: 'Bad Request: The target server could not understand the request due to invalid syntax.',
    401: 'Unauthorized: Access to this page requires valid authentication credentials.',
    403: 'Forbidden: The server understood the request but refuses to authorize it.',
    404: 'Not Found: The target server is reachable, but the requested page does not exist.',
    405: 'Method Not Allowed: The HTTP method used is not supported by the endpoint.',
    408: 'Request Timeout: The server timed out waiting for the request.',
    429: 'Too Many Requests: Rate limiting triggered on the target website.',
    500: 'Internal Server Error: The website server encountered an unexpected condition that prevented it from fulfilling the request.',
    502: 'Bad Gateway: The server received an invalid response from the upstream server.',
    503: 'Service Unavailable: The website server is currently unable to handle the request due to maintenance or overload.',
    504: 'Gateway Timeout: The upstream server failed to send a request in the time allowed.',
  };
  return map[code] || `HTTP ${code}: Server returned HTTP status code ${code}`;
};

/**
 * Performs a single HTTP check against a website target.
 * @param {Object} website - Website document or object
 * @param {Object} io - Optional Socket.IO server instance for real-time broadcasts
 */
const checkWebsite = async (website, io = null) => {
  const startTime = Date.now();
  let statusCode = null;
  let responseTime = 0;
  let isOnline = false;
  let statusCategory = 'offline';
  let errorType = null;
  let errorMessage = null;

  try {
    const response = await axios.get(website.url, {
      proxy: false, // Ensure direct connection for accurate latency & health measurement
      timeout: 10000, // 10 seconds timeout
      maxRedirects: 5,
      maxContentLength: 2 * 1024 * 1024, // 2MB max response
      validateStatus: (status) => true, // Don't throw for 4xx/5xx so we can measure response latency
      headers: {
        'User-Agent': 'PredictWeb-Monitor/1.0',
        'Accept': '*/*',
        'Cache-Control': 'no-cache',
      },
    });

    responseTime = Date.now() - startTime;
    statusCode = response.status;

    if (statusCode >= 200 && statusCode < 400) {
      isOnline = true;
      if (responseTime > 5000) {
        statusCategory = 'degraded';
        errorType = 'SLOW_RESPONSE';
        errorMessage = `Degraded performance: The website took ${responseTime}ms to respond (threshold: >5000ms).`;
      } else if (responseTime > 3000) {
        statusCategory = 'slow';
        errorType = 'SLOW_RESPONSE';
        errorMessage = `Slow response detected: The website took ${responseTime}ms to respond (threshold: >3000ms).`;
      } else {
        statusCategory = 'online';
        errorType = null;
        errorMessage = null;
      }
    } else if (statusCode >= 400 && statusCode < 500) {
      // Client-side / page missing: distinguished from complete outage
      isOnline = false;
      statusCategory = 'degraded';
      errorType = 'HTTP_ERROR';
      errorMessage = getStatusExplanation(statusCode);
    } else {
      // 5xx Server Outage
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'HTTP_ERROR';
      errorMessage = getStatusExplanation(statusCode);
    }
  } catch (err) {
    responseTime = Date.now() - startTime;

    const errCode = err.code || err.cause?.code || '';
    const errMsg = (err.message || '').toLowerCase();

    if (errCode === 'ECONNABORTED' || errCode === 'ETIMEDOUT' || errMsg.includes('timeout')) {
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'TIMEOUT';
      errorMessage = 'Connection timed out: The website did not respond within the 10-second threshold.';
    } else if (errCode === 'ENOTFOUND' || errMsg.includes('enotfound')) {
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'DNS_ERROR';
      errorMessage = `DNS resolution failed: Domain '${website.url}' could not be resolved.`;
    } else if (
      errCode === 'ECONNREFUSED' ||
      errCode === 'ECONNRESET' ||
      errMsg.includes('econnrefused') ||
      errMsg.includes('econnreset') ||
      errMsg.includes('connect econnrefused')
    ) {
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'CONNECTION_REFUSED';
      errorMessage = 'Connection refused: The target server actively rejected or reset the connection.';
    } else if (
      errCode === 'CERT_HAS_EXPIRED' ||
      errCode === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      errCode === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
      errMsg.includes('ssl') ||
      errMsg.includes('cert')
    ) {
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'SSL_ERROR';
      errorMessage = `SSL certificate verification failed: ${err.message}`;
    } else {
      isOnline = false;
      statusCategory = 'offline';
      errorType = 'NETWORK_ERROR';
      errorMessage = `Network error: ${err.message || 'Unable to connect to target host'}`;
    }
  }

  // Record log in database
  const log = await MonitoringLog.create({
    userId: website.userId,
    websiteId: website._id,
    url: website.url,
    statusCode,
    responseTime,
    isOnline,
    statusCategory,
    errorType,
    errorMessage,
    checkedAt: new Date(),
  });

  // Process incident lifecycle & update website doc
  const lifecycle = await processFailureLifecycle(
    {
      isOnline,
      errorType,
      errorMessage,
      statusCode,
      responseTime,
      statusCategory,
    },
    website
  );

  // If Socket.IO is provided, emit real-time event to user room
  if (io) {
    io.to(`user_${website.userId}`).emit('website_checked', {
      websiteId: website._id,
      name: website.name,
      url: website.url,
      currentStatus: statusCategory,
      isOnline,
      statusCode,
      responseTime,
      errorType,
      errorMessage,
      checkedAt: log.checkedAt,
      uptimePercentage: lifecycle.uptime24h,
      eventType: lifecycle.eventType,
    });
  }

  return {
    log,
    lifecycle,
    isOnline,
    statusCategory,
    statusCode,
    responseTime,
    errorType,
    errorMessage,
  };
};

export {
  checkWebsite,
  getStatusExplanation,
};
export default {
  checkWebsite,
  getStatusExplanation,
};
