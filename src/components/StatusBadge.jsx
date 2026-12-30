import React from 'react';

export default function StatusBadge({ label, state }) {
  return <span className={`badge badge-${state}`}>{label}</span>;
}
