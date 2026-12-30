import React, { useCallback, useEffect, useState } from 'react';
import { config } from '../config.js';
import { fetchHealth, fetchDevices } from './api.js';
import DeviceList from './components/DeviceList.jsx';
import StatusBadge from './components/StatusBadge.jsx';

export default function App() {
  const [health, setHealth] = useState(null);
  const [devices, setDevices] = useState([]);
  const [devicesArePlaceholders, setDevicesArePlaceholders] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const healthData = await fetchHealth();
      setHealth(healthData);
      setError(null);

      const deviceData = await fetchDevices();
      setDevices(deviceData.devices);
      setDevicesArePlaceholders(!deviceData.configured || deviceData.devices.length === 0);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, config.statusPollMs);
    return () => clearInterval(interval);
  }, [refresh]);

  const proxyUp = Boolean(health);
  const ringConfigured = Boolean(health?.ring?.configured);
  const shownDevices = devicesArePlaceholders ? config.placeholderDevices : devices;

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>{config.appName}</h1>
        <div className="badges">
          <StatusBadge
            label={`Proxy ${proxyUp ? 'connected' : 'offline'}`}
            state={proxyUp ? 'up' : 'down'}
          />
          <StatusBadge
            label={`Ring account ${ringConfigured ? 'linked' : 'not linked'}`}
            state={ringConfigured ? 'up' : 'pending'}
          />
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="panel">
        <h2>Devices</h2>
        {devicesArePlaceholders ? (
          <p className="hint">
            Showing placeholder devices. Link a Ring account and configure server/.env to load real devices.
          </p>
        ) : null}
        <DeviceList devices={shownDevices} placeholder={devicesArePlaceholders} />
      </section>

      <footer className="dashboard-footer">
        <span>
          Backend health:{' '}
          {health ? `ok (uptime ${Math.floor(health.uptime)}s)` : 'unknown'}
        </span>
      </footer>
    </main>
  );
}
