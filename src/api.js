import { config } from '../config.js';

async function getJson(path) {
  const response = await fetch(`${config.apiBaseUrl}${path}`);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${path}`);
  }
  return response.json();
}

export function fetchHealth() {
  return getJson('/health');
}

export function fetchDevices() {
  return getJson('/devices');
}
