import http from 'http';
import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Website from '../models/Website.js';
import MonitoringLog from '../models/MonitoringLog.js';
import FailureEvent from '../models/FailureEvent.js';
import { checkWebsite } from '../services/monitorService.js';

async function runEndToEndSimulation() {
  console.log('--- Starting Complete End-to-End Fault Simulation Test ---');

  // 1. Launch embedded mock server on port 4999
  const mockApp = express();
  mockApp.get('/', (req, res) => res.status(200).send('OK'));
  mockApp.get('/error', (req, res) => res.status(500).send('Internal Error'));
  mockApp.get('/unavailable', (req, res) => res.status(503).send('Unavailable'));
  mockApp.get('/not-found', (req, res) => res.status(404).send('Not Found'));
  mockApp.get('/slow', (req, res) => {
    setTimeout(() => res.status(200).send('Slow Response OK'), 3200);
  });

  const mockServer = http.createServer(mockApp);
  await new Promise((resolve) => mockServer.listen(4999, resolve));
  console.log('[PASS] Mock Test Server listening on http://localhost:4999');

  // 2. Connect to database
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/monitoring_db';
  await mongoose.connect(mongoUri);

  const testEmail = 'e2e_simulation@example.com';
  await User.deleteOne({ email: testEmail });
  const user = await User.create({
    name: 'E2E Tester',
    email: testEmail,
    password: 'password123',
  });

  // Enable local testing in env for this run
  process.env.ALLOW_LOCAL_MONITORING = 'true';

  // Test 1: HTTP 200 Healthy
  console.log('\n[Probe 1] Testing HTTP 200 (Healthy)...');
  const site200 = await Website.create({
    userId: user._id,
    name: 'Mock 200 Target',
    url: 'http://localhost:4999/',
  });
  const res200 = await checkWebsite(site200);
  if (!res200.isOnline || res200.statusCode !== 200 || res200.statusCategory !== 'online') {
    throw new Error(`Probe 1 failed: Expected online HTTP 200, got ${res200.statusCode}`);
  }
  console.log(`[PASS] HTTP 200 detected: isOnline=${res200.isOnline}, latency=${res200.responseTime}ms`);

  // Test 2: HTTP 500 Server Error
  console.log('\n[Probe 2] Testing HTTP 500 (Internal Server Error)...');
  const site500 = await Website.create({
    userId: user._id,
    name: 'Mock 500 Target',
    url: 'http://localhost:4999/error',
  });
  const res500 = await checkWebsite(site500);
  if (res500.isOnline || res500.statusCode !== 500 || res500.errorType !== 'HTTP_ERROR') {
    throw new Error(`Probe 2 failed: Expected offline HTTP 500`);
  }
  console.log(`[PASS] HTTP 500 detected: isOnline=${res500.isOnline}, errorType=${res500.errorType}`);

  // Test 3: HTTP 503 Unavailable
  console.log('\n[Probe 3] Testing HTTP 503 (Service Unavailable)...');
  const site503 = await Website.create({
    userId: user._id,
    name: 'Mock 503 Target',
    url: 'http://localhost:4999/unavailable',
  });
  const res503 = await checkWebsite(site503);
  if (res503.isOnline || res503.statusCode !== 503) {
    throw new Error(`Probe 3 failed: Expected HTTP 503`);
  }
  console.log(`[PASS] HTTP 503 detected: isOnline=${res503.isOnline}, message='${res503.errorMessage}'`);

  // Test 4: HTTP 404 (Distinguished from complete outage)
  console.log('\n[Probe 4] Testing HTTP 404 (Distinguished client error)...');
  const site404 = await Website.create({
    userId: user._id,
    name: 'Mock 404 Target',
    url: 'http://localhost:4999/not-found',
  });
  const res404 = await checkWebsite(site404);
  if (res404.statusCode !== 404 || res404.statusCategory !== 'degraded') {
    throw new Error(`Probe 4 failed: Expected degraded HTTP 404`);
  }
  console.log(`[PASS] HTTP 404 distinguished: statusCategory='${res404.statusCategory}', msg='${res404.errorMessage}'`);

  // Test 5: Slow Response (>3000ms)
  console.log('\n[Probe 5] Testing Slow Response (>3,000ms threshold)...');
  const siteSlow = await Website.create({
    userId: user._id,
    name: 'Mock Slow Target',
    url: 'http://localhost:4999/slow',
  });
  const resSlow = await checkWebsite(siteSlow);
  if (!resSlow.isOnline || resSlow.statusCategory !== 'slow') {
    throw new Error(`Probe 5 failed: Expected statusCategory='slow', got ${resSlow.statusCategory}`);
  }
  console.log(`[PASS] Slow response detected: latency=${resSlow.responseTime}ms, statusCategory='${resSlow.statusCategory}'`);

  // Test 6: Stop server and verify Connection Refused failure
  console.log('\n[Probe 6] Stopping mock server to simulate connection refusal outage...');
  await new Promise((resolve) => mockServer.close(resolve));
  const resCut = await checkWebsite(site200);
  if (resCut.isOnline || resCut.errorType !== 'CONNECTION_REFUSED') {
    throw new Error(`Probe 6 failed: Expected CONNECTION_REFUSED, got ${resCut.errorType}`);
  }
  console.log(`[PASS] Connection Refused detected: isOnline=${resCut.isOnline}, errorType='${resCut.errorType}'`);

  // Test 7: Restart server and verify Recovery Event
  console.log('\n[Probe 7] Restarting server to verify automated incident recovery...');
  const restartedServer = http.createServer(mockApp);
  await new Promise((resolve) => restartedServer.listen(4999, resolve));
  const resRecovered = await checkWebsite(site200);
  if (!resRecovered.isOnline || resRecovered.lifecycle.eventType !== 'RECOVERY') {
    throw new Error(`Probe 7 failed: Expected RECOVERY event, got ${resRecovered.lifecycle.eventType}`);
  }
  console.log(`[PASS] Recovery confirmed: eventType='${resRecovered.lifecycle.eventType}', incidentStatus='resolved'`);

  // Close server and cleanup
  await new Promise((resolve) => restartedServer.close(resolve));
  await MonitoringLog.deleteMany({ userId: user._id });
  await FailureEvent.deleteMany({ userId: user._id });
  await Website.deleteMany({ userId: user._id });
  await User.deleteOne({ _id: user._id });
  await mongoose.disconnect();

  console.log('\n=======================================================');
  console.log('All 7 End-to-End Simulation & Fault Injection Tests PASSED!');
  console.log('=======================================================\n');
}

runEndToEndSimulation().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
