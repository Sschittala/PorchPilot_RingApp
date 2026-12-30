// Non-sensitive frontend configuration only.
// Secrets, tokens, and Ring credentials live in server/.env and never reach the browser.
export const config = {
  appName: 'PorchPilot',
  apiBaseUrl: '/api',
  statusPollMs: 30000,
  placeholderDevices: [
    { id: 'placeholder-front-door', name: 'Front Door Camera' },
    { id: 'placeholder-backyard', name: 'Backyard Camera' },
    { id: 'placeholder-driveway', name: 'Driveway Camera' }
  ]
};
