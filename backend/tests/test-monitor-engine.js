import mongoose from 'mongoose';
import User from '../models/User.js';
import Website from '../models/Website.js';
import MonitoringLog from '../models/MonitoringLog.js';
import FailureEvent from '../models/FailureEvent.js';
import { processFailureLifecycle, calculateUptime } from '../services/failureDetectionService.js';

async function testMonitoringEngine() {
  console.log('--- Testing Monitoring Engine & Failure Lifecycle ---');

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/monitoring_db';
  await mongoose.connect(mongoUri);

  const testEmail = 'monitor_engine_test@example.com';
  await User.deleteOne({ email: testEmail });
  const user = await User.create({
    name: 'Engine Tester',
    email: testEmail,
    password: 'password123',
  });

  const site = await Website.create({
    userId: user._id,
    name: 'Test Failure Target',
    url: 'https://test-failure-target.example.org',
    monitoringInterval: 60,
  });

  // Step 1: Simulate 1st failure (e.g. HTTP 500)
  console.log('Simulating failure check 1 (HTTP 500)...');
  const fail1 = await processFailureLifecycle(
    {
      isOnline: false,
      errorType: 'HTTP_ERROR',
      errorMessage: 'Internal Server Error (HTTP 500)',
      statusCode: 500,
      responseTime: 450,
      statusCategory: 'offline',
    },
    site
  );

  let activeIncidents = await FailureEvent.find({ websiteId: site._id, incidentStatus: 'ongoing' });
  if (activeIncidents.length !== 1) throw new Error('Expected 1 active ongoing incident');
  if (fail1.eventType !== 'NEW_OUTAGE') throw new Error('Expected NEW_OUTAGE event');
  console.log(`[PASS] New outage incident recorded: ID ${activeIncidents[0]._id}`);

  // Step 2: Simulate 2nd consecutive failure (e.g. HTTP 503)
  console.log('Simulating consecutive failure check 2 (HTTP 503)...');
  const fail2 = await processFailureLifecycle(
    {
      isOnline: false,
      errorType: 'HTTP_ERROR',
      errorMessage: 'Service Unavailable (HTTP 503)',
      statusCode: 503,
      responseTime: 500,
      statusCategory: 'offline',
    },
    site
  );

  activeIncidents = await FailureEvent.find({ websiteId: site._id, incidentStatus: 'ongoing' });
  if (activeIncidents.length !== 1) throw new Error('Expected still 1 active ongoing incident (no duplicates)');
  if (activeIncidents[0].consecutiveFailureCount !== 2) throw new Error('Expected consecutiveFailureCount = 2');
  console.log('[PASS] Consecutive failure correctly grouped into existing incident without duplication');

  // Step 3: Simulate recovery (HTTP 200)
  console.log('Simulating website recovery check (HTTP 200)...');
  const recovery = await processFailureLifecycle(
    {
      isOnline: true,
      errorType: null,
      errorMessage: null,
      statusCode: 200,
      responseTime: 180,
      statusCategory: 'online',
    },
    site
  );

  if (recovery.eventType !== 'RECOVERY') throw new Error('Expected RECOVERY event');
  const resolvedIncident = await FailureEvent.findById(activeIncidents[0]._id);
  if (resolvedIncident.incidentStatus !== 'resolved') throw new Error('Incident not marked resolved');
  if (!resolvedIncident.recoveredAt) throw new Error('recoveredAt timestamp missing');
  console.log(`[PASS] Website recovery confirmed. Incident duration: ${resolvedIncident.duration}s`);

  // Cleanup
  await MonitoringLog.deleteMany({ userId: user._id });
  await FailureEvent.deleteMany({ userId: user._id });
  await Website.deleteOne({ _id: site._id });
  await User.deleteOne({ _id: user._id });
  await mongoose.disconnect();

  console.log('All Monitoring Engine & Incident Lifecycle tests PASSED!\n');
}

testMonitoringEngine().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
