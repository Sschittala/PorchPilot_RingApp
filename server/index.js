'use strict';

require('dotenv').config();

const express = require('express');
const logger = require('./logger');
const ring = require('./ring-client');

const app = express();
const port = Number(process.env.PORT || 3001);

// Request logging
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    logger.info(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
  });
  next();
});

// Health check for the local proxy
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    ring: {
      configured: ring.isRingConfigured()
    }
  });
});

// Summarize a device-capabilities resource (JSON:API) into a short label.
function summarizeCapabilities(capabilities) {
  const attributes = (capabilities && capabilities.attributes) || {};
  const parts = [];
  if (attributes.button_press && attributes.button_press.supported === true) {
    parts.push('doorbell');
  }
  if (attributes.two_way_audio && attributes.two_way_audio.supported === true) {
    parts.push('two-way talk');
  }
  const video = attributes.video;
  if (video && Array.isArray(video.codecs) && video.codecs.length > 0) {
    parts.push(`camera ${video.max_resolution || ''}`.trim());
  }
  if (attributes.motion_detection) {
    parts.push('motion');
  }
  return parts.length > 0 ? parts.join(' · ') : 'capabilities unavailable';
}

function includedById(payload) {
  const map = new Map();
  for (const item of payload.included || []) {
    map.set(`${item.type}:${item.id}`, item);
  }
  return map;
}

// Device list. Calls Ring device discovery on the backend when credentials are
// configured; otherwise returns an empty list so the frontend shows placeholders.
app.get('/api/devices', async (req, res, next) => {
  try {
    if (!ring.isRingConfigured()) {
      return res.json({
        configured: false,
        devices: [],
        message: 'Ring credentials are not configured in server/.env'
      });
    }

    const payload = await ring.discoverDevices();
    const included = includedById(payload);

    const devices = (payload.data || []).map((device) => {
      const relationships = device.relationships || {};
      const statusRef = relationships.status && relationships.status.data;
      const capabilitiesRef = relationships.capabilities && relationships.capabilities.data;

      const status = statusRef
        ? included.get(`${statusRef.type}:${statusRef.id}`)
        : null;
      const capabilities = capabilitiesRef
        ? included.get(`${capabilitiesRef.type}:${capabilitiesRef.id}`)
        : null;

      return {
        id: device.id,
        name: (device.attributes && device.attributes.name) || 'Unnamed device',
        online: Boolean(status && status.attributes && status.attributes.online),
        capabilitiesSummary: summarizeCapabilities(capabilities)
      };
    });

    return res.json({ configured: true, devices });
  } catch (err) {
    return next(err);
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler — logs server-side, returns a safe message without secrets
app.use((err, req, res, next) => {
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}: ${err.message}`);
  res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error' });
});

app.listen(port, () => {
  logger.info(`PorchPilot backend proxy listening on http://localhost:${port}`);
  logger.info(`Ring credentials configured: ${ring.isRingConfigured()}`);
  if (!ring.isRingConfigured()) {
    logger.warn('Set RING_ACCESS_TOKEN or the refresh-token variables in server/.env to enable Ring API calls');
  }
});
