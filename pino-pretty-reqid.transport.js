'use strict';

const pinoPretty = require('pino-pretty');
const { Transform } = require('stream');

function createEmptyObjectStripper(destination) {
  const ansi = '(?:\\x1b\\[[0-9;]*m)?';
  const emptyObjectAtEnd = new RegExp(`\\s${ansi}\\{\\}${ansi}(?=\\r?\\n|$)`, 'g');
  const strip = new Transform({
    transform(chunk, _enc, cb) {
      const text = chunk.toString().replace(emptyObjectAtEnd, '');
      cb(null, text);
    },
  });
  strip.pipe(destination);
  return strip;
}

module.exports = function buildConsolePrettyTransport(options = {}) {
  const destination = createEmptyObjectStripper(process.stdout);
  return pinoPretty({
    colorize: true,
    singleLine: false,
    hideObject: true,
    ...options,
    destination,
    customPrettifiers: {
      level: (_value, _key, log, { labelColorized }) => {
        const reqId = log && log.reqId ? `[${log.reqId}] ` : '';
        return `${reqId}${labelColorized}`;
      },
      reqId: () => undefined,
      ...(options.customPrettifiers || {}),
    },
  });
};
