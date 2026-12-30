import React from 'react';

export default function DeviceList({ devices, placeholder }) {
  if (!devices || devices.length === 0) {
    return <p className="hint">No devices available.</p>;
  }

  return (
    <ul className="device-list">
      {devices.map((device) => (
        <li key={device.id} className="device-row">
          <span className="device-name">{device.name}</span>
          <span className="device-meta">
            {placeholder
              ? 'placeholder'
              : `${device.online ? 'online' : 'offline'} · ${device.capabilitiesSummary}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
