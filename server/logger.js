'use strict';

function timestamp() {
  return new Date().toISOString();
}

function log(level, message, extra) {
  const line = `[${timestamp()}] [${level}] ${message}`;
  if (extra !== undefined) {
    console.log(line, extra);
  } else {
    console.log(line);
  }
}

module.exports = {
  info: (message, extra) => log('info', message, extra),
  warn: (message, extra) => log('warn', message, extra),
  error: (message, extra) => log('error', message, extra)
};
