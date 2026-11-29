'use strict';

/**
 * Omni-Environment Build & Security Verification Script
 * Pings local Docker/Wrangler/Vite endpoints, validates security headers,
 * tests CORS rejection, and sends a dummy 16kHz 16-bit PCM WAV payload.
 */

const WORKER_URL = (process.env.WORKER_URL || 'http://127.0.0.1:8788').replace(/\/+$/, '');
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://127.0.0.1:5173').replace(/\/+$/, '');
const REQUEST_TIMEOUT_MS = 10_000;

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function createDummyWavBuffer(sampleRate = 16000, durationSeconds = 0.1) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataByteLength = numSamples * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataByteLength);

  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataByteLength, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataByteLength, 40);

  return buffer;
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function verifySecurityHeaders(headers, label) {
  const required = [
    'content-security-policy',
    'strict-transport-security',
    'x-frame-options',
    'x-content-type-options',
  ];
  for (const name of required) {
    const value = headers.get(name);
    assert(value && value.trim().length > 0, `${label}: Missing security header "${name}"`);
  }
  assert(
    headers.get('x-frame-options')?.toUpperCase() === 'DENY',
    `${label}: Expected X-Frame-Options to be DENY`
  );
}

async function verifyWorkerHealth() {
  const res = await fetchWithTimeout(`${WORKER_URL}/api/health`);
  assert(res.status === 200, `Worker /api/health returned ${res.status}`);
  verifySecurityHeaders(res.headers, 'Worker /api/health');

  const body = await res.json();
  assert(body && body.status === 'ok', 'Worker /api/health did not return status: "ok"');
  console.log(`[PASS] Worker /api/health OK (mode=${body.mode || 'unknown'})`);
}

async function verifyCorsRejection() {
  const res = await fetchWithTimeout(`${WORKER_URL}/api/process-text`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://unauthorized-origin.example.com',
    },
    body: JSON.stringify({ text: 'CORS probe' }),
  });
  assert(res.status === 403, `Expected HTTP 403 for unauthorized Origin, got ${res.status}`);
  verifySecurityHeaders(res.headers, 'Worker CORS 403');
  console.log('[PASS] Unauthorized Origin explicitly rejected with HTTP 403');
}

async function verifyDummyAudioUpload() {
  const wavBuffer = createDummyWavBuffer(16000, 0.1);
  const form = new FormData();
  form.append('file', new Blob([wavBuffer], { type: 'audio/wav' }), 'verify-probe.wav');
  form.append('llmProvider', 'gemini');
  form.append('llmModel', 'models/gemini-1.5-flash');

  const res = await fetchWithTimeout(`${WORKER_URL}/api/process-audio`, {
    method: 'POST',
    body: form,
  });

  verifySecurityHeaders(res.headers, 'Worker /api/process-audio');
  const rawText = await res.text();

  assert(!/at\s+[\w.$]+\s*\(/.test(rawText), 'Response leaked stack trace');
  assert(!/https?:\/\/generativelanguage/i.test(rawText), 'Response leaked upstream URL');

  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Expected JSON response from /api/process-audio, got: ${rawText.slice(0, 120)}`);
  }

  assert(
    res.status === 200 || (res.status >= 400 && res.status < 500 && typeof parsed.error === 'string'),
    `Unexpected /api/process-audio status ${res.status}`
  );
  console.log(`[PASS] Dummy 16kHz WAV payload handled cleanly (HTTP ${res.status})`);
}

async function verifyFrontendProxy() {
  const res = await fetchWithTimeout(`${FRONTEND_URL}/api/health`);
  assert(res.status === 200, `Frontend proxy /api/health returned ${res.status}`);
  verifySecurityHeaders(res.headers, 'Frontend proxy /api/health');
  console.log('[PASS] Frontend Vite proxy to Worker /api/health OK');
}

async function main() {
  console.log(`Verifying Arzi-Bol endpoints (WORKER_URL=${WORKER_URL}, FRONTEND_URL=${FRONTEND_URL})...`);
  await verifyWorkerHealth();
  await verifyCorsRejection();
  await verifyDummyAudioUpload();
  await verifyFrontendProxy();
  console.log('=== All omni-environment verification checks PASSED ===');
}

main().catch((err) => {
  console.error('[FAIL]', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
