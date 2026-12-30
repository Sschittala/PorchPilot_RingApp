'use strict';

// Thin client for the Ring Partner API (Amazon Vision API).
// Every authenticated Ring request in PorchPilot happens here, on the backend.
// Endpoint and header requirements follow the Ring Appstore partner documentation:
//   - Base URL: https://api.amazonvision.com
//   - Auth: OAuth 2.0 Bearer access token (~4h lifetime)
//   - Refresh: POST https://oauth.ring.com/oauth/token with
//     grant_type=refresh_token (refresh token ~30 day lifetime)
//   - Every request must send User-Agent ("app/version") and Hardware_Id headers.

const logger = require('./logger');

let cachedAccessToken = null;

function env(name) {
  return (process.env[name] || '').trim();
}

function hasRefreshCredentials() {
  return Boolean(
    env('RING_REFRESH_TOKEN') && env('RING_CLIENT_ID') && env('RING_CLIENT_SECRET')
  );
}

function isRingConfigured() {
  return Boolean(env('RING_ACCESS_TOKEN') || hasRefreshCredentials());
}

async function exchangeRefreshToken() {
  const tokenUrl = env('RING_OAUTH_TOKEN_URL') || 'https://oauth.ring.com/oauth/token';
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: env('RING_REFRESH_TOKEN'),
    client_id: env('RING_CLIENT_ID'),
    client_secret: env('RING_CLIENT_SECRET')
  });

  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': `${env('APP_NAME') || 'PorchPilot'}/${env('APP_VERSION') || '0.1.0'}`
    },
    body: body.toString()
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Ring token refresh failed (${response.status}): ${detail}`);
  }

  const tokens = await response.json();
  if (!tokens.access_token) {
    throw new Error('Ring token refresh returned no access_token');
  }
  return tokens;
}

// Resolves the Bearer token used for Ring API calls. Uses the access token from
// the environment when present, otherwise exchanges the refresh token once and
// caches the result in memory (never logged, never sent to the browser).
async function getAccessToken() {
  if (env('RING_ACCESS_TOKEN')) {
    return env('RING_ACCESS_TOKEN');
  }
  if (cachedAccessToken) {
    return cachedAccessToken;
  }
  if (!hasRefreshCredentials()) {
    return null;
  }
  const tokens = await exchangeRefreshToken();
  cachedAccessToken = tokens.access_token;
  logger.info('Obtained Ring access token via refresh-token exchange');
  return cachedAccessToken;
}

function requiredHeaders(accessToken) {
  const appName = env('APP_NAME') || 'PorchPilot';
  const appVersion = env('APP_VERSION') || '0.1.0';
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
    'User-Agent': `${appName}/${appVersion}`
  };
  const hardwareId = env('HARDWARE_ID');
  if (hardwareId) {
    headers['Hardware_Id'] = hardwareId;
  }
  return headers;
}

async function ringFetch(path, options = {}) {
  const baseUrl = (env('RING_API_BASE_URL') || 'https://api.amazonvision.com').replace(/\/$/, '');
  const accessToken = await getAccessToken();
  if (!accessToken) {
    const error = new Error('Ring credentials are not configured on the backend');
    error.statusCode = 503;
    throw error;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...requiredHeaders(accessToken), ...(options.headers || {}) }
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    logger.error(`Ring API request failed: ${path} (${response.status})`, detail);
    const error = new Error(`Ring API request to ${path} failed (${response.status})`);
    error.statusCode = response.status;
    error.ringStatus = response.status;
    throw error;
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
}

// Device discovery: GET /v1/devices?include=status,capabilities
// Returns the JSON:API compound document from Ring.
function discoverDevices() {
  return ringFetch('/v1/devices?include=status,capabilities');
}

module.exports = {
  isRingConfigured,
  discoverDevices,
  ringFetch
};
