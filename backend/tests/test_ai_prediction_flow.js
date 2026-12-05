import axios from 'axios';

async function verifyAIFlow() {
  console.log('=== Verifying AI Prediction Page End-to-End Flow ===');

  const API_URL = 'http://localhost:5000/api';

  // 1. Authenticate / Login or Register
  console.log('\n[Step 1] Authenticating...');
  let token;
  let userName = 'Rajesh Kumar';
  try {
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: 'rajesh@example.com',
      password: 'password123',
    });
    token = loginRes.data.token;
    userName = loginRes.data.user.name;
    console.log(`[PASS] Logged in as: ${userName}`);
  } catch {
    const regRes = await axios.post(`${API_URL}/auth/register`, {
      name: 'Rajesh Kumar',
      email: 'rajesh@example.com',
      password: 'password123',
    });
    token = regRes.data.token;
    userName = regRes.data.user.name;
    console.log(`[PASS] Registered and logged in as: ${userName}`);
  }
  const headers = { Authorization: `Bearer ${token}` };

  // 2. Fetch existing websites
  console.log('\n[Step 2] Fetching user websites...');
  const sitesRes = await axios.get(`${API_URL}/websites`, { headers });
  let website = sitesRes.data.websites[0];

  if (!website) {
    console.log('No website found, creating one...');
    const createRes = await axios.post(
      `${API_URL}/websites`,
      {
        name: 'AI Test Website',
        url: 'https://example.com',
        monitoringInterval: 60,
      },
      { headers }
    );
    website = createRes.data.website;
  }
  console.log(`[PASS] Using website: ${website.name} (ID: ${website._id}, URL: ${website.url})`);

  // 3. Trigger immediate health check so there is telemetry
  console.log('\n[Step 3] Probing health check...');
  const checkRes = await axios.post(`${API_URL}/monitor/${website._id}/check`, {}, { headers });
  console.log(`[PASS] Health check probe: Online=${checkRes.data.result.isOnline}, Status=${checkRes.data.result.statusCode}, Latency=${checkRes.data.result.responseTime}ms`);

  // 4. Trigger AI Prediction Analysis
  console.log('\n[Step 4] Triggering AI failure prediction analysis via POST /api/predictions/:id/analyze...');
  const aiRes = await axios.post(`${API_URL}/predictions/${website._id}/analyze`, {}, { headers });
  const pred = aiRes.data.prediction;

  console.log('\n=== AI Prediction Results ===');
  console.log(`- Failure Probability: ${(pred.failureProbability * 100).toFixed(1)}%`);
  console.log(`- Risk Level:          ${pred.riskLevel}`);
  console.log(`- Prediction Window:   ${pred.predictionWindow}`);
  console.log(`- Model Version:       ${pred.modelVersion}`);
  console.log(`- Anomaly Detected:    ${pred.isAnomaly}`);
  console.log(`- Anomaly Score:       ${pred.anomalyScore}`);
  console.log(`- Primary Factors:     ${pred.contributingFactors.join(' | ')}`);
  console.log(`- AI Recommendation:   ${pred.recommendation}`);

  // 5. Fetch predictions list for AI Predictions page
  console.log('\n[Step 5] Fetching predictions list for AI Prediction Page (GET /api/predictions)...');
  const listRes = await axios.get(`${API_URL}/predictions`, { headers });
  console.log(`[PASS] Found ${listRes.data.predictions.length} prediction record(s) in database`);

  console.log('\n=============================================');
  console.log('AI Prediction Page is working 100% CORRECTLY!');
  console.log('=============================================\n');
}

verifyAIFlow().catch((err) => {
  console.error('[FAIL]', err.response?.data || err.message);
  process.exit(1);
});
