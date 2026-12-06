import cron from 'node-cron';
import Website from '../models/Website.js';
import { checkWebsite } from '../services/monitorService.js';
import { analyzeWebsite } from '../services/predictionService.js';

let isCronRunning = false;

/**
 * Initializes the background scheduled monitoring worker.
 * @param {Object} io - Socket.IO instance
 */
const startMonitoringCron = (io) => {
  console.log('[Cron] Initializing automated website health monitor (every 1 min)...');

  // Runs every minute
  const task = cron.schedule('* * * * *', async () => {
    if (isCronRunning) {
      console.log('[Cron] Previous monitoring run still in progress. Skipping cycle to avoid overlap.');
      return;
    }

    isCronRunning = true;
    try {
      const now = Date.now();
      // Fetch all active monitored websites
      const activeWebsites = await Website.find({ isActive: true });

      if (!activeWebsites || activeWebsites.length === 0) {
        isCronRunning = false;
        return;
      }

      // Filter websites that are due for a health check based on their monitoringInterval
      const eligibleSites = activeWebsites.filter((site) => {
        if (!site.lastCheckedAt) return true;
        const elapsedSeconds = (now - new Date(site.lastCheckedAt).getTime()) / 1000;
        return elapsedSeconds >= (site.monitoringInterval || 60) - 5; // 5-second buffer for cron skew
      });

      if (eligibleSites.length === 0) {
        isCronRunning = false;
        return;
      }

      console.log(`[Cron] Checking ${eligibleSites.length} eligible website(s)...`);

      // Controlled concurrency: Process in chunks of 5
      const CHUNK_SIZE = 5;
      for (let i = 0; i < eligibleSites.length; i += CHUNK_SIZE) {
        const chunk = eligibleSites.slice(i, i + CHUNK_SIZE);
        await Promise.allSettled(
          chunk.map(async (site) => {
            try {
              const checkResult = await checkWebsite(site, io);
              const eventType = checkResult?.lifecycle?.eventType;
              const statusCat = checkResult?.statusCategory;
              if (
                eventType === 'NEW_OUTAGE' ||
                eventType === 'RECOVERY' ||
                statusCat !== 'online' ||
                !site.failureRisk ||
                site.failureRisk === 'Unknown'
              ) {
                await analyzeWebsite(site._id, site.userId).catch((aiErr) => {
                  console.warn(`[Cron AI Warning] ${site.name}: ${aiErr.message}`);
                });
              }
            } catch (err) {
              console.error(`[Cron Check Error] Failed checking ${site.name} (${site.url}):`, err.message);
            }
          })
        );
      }
    } catch (error) {
      console.error('[Cron Worker Error]', error.message);
    } finally {
      isCronRunning = false;
    }
  });

  return task;
};

export { startMonitoringCron };
export default { startMonitoringCron };
