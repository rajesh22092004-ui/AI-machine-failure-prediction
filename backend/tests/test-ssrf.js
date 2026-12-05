import { validateUrlSafety } from '../utils/validateUrl.js';

async function runTests() {
  console.log('--- Testing SSRF & URL Safety Validation ---');

  const testCases = [
    { url: 'http://localhost:3000', expected: false },
    { url: 'http://127.0.0.1:8080', expected: false },
    { url: 'http://169.254.169.254/latest/meta-data', expected: false },
    { url: 'http://192.168.1.1/admin', expected: false },
    { url: 'http://10.0.0.5', expected: false },
    { url: 'http://172.16.0.1', expected: false },
    { url: 'ftp://ftp.example.com', expected: false },
    { url: 'file:///etc/passwd', expected: false },
    { url: 'https://google.com', expected: true },
    { url: 'https://github.com', expected: true },
  ];

  let passed = 0;
  for (const tc of testCases) {
    const res = await validateUrlSafety(tc.url);
    const ok = res.isValid === tc.expected;
    if (ok) {
      console.log(`[PASS] ${tc.url} -> isValid: ${res.isValid} (${res.message || 'OK'})`);
      passed++;
    } else {
      console.error(`[FAIL] ${tc.url} -> expected ${tc.expected}, got ${res.isValid}: ${res.message}`);
    }
  }

  console.log(`\nResults: ${passed}/${testCases.length} tests passed.`);
  if (passed === testCases.length) {
    console.log('SSRF Validation is working flawlessly!');
  } else {
    process.exit(1);
  }
}

runTests();
