'use strict';

const pinoPretty = require('pino-pretty');
const buildPinoRoll = require('pino-roll');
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

module.exports = async function buildPrettyRollingTransport(options = {}) {
  const {
    file,
    frequency = 'daily',
    dateFormat = 'yyyy-MM-dd',
    mkdir = true,
    extension,
    limit,
    symlink,
    size,
    ...prettyOptions
  } = options;

  const rollingStream = await buildPinoRoll({
    file,
    frequency,
    dateFormat,
    mkdir,
    extension,
    limit,
    symlink,
    size,
  });
  const destination = createEmptyObjectStripper(rollingStream);

  return pinoPretty({
    colorize: false,
    singleLine: false,
    hideObject: true,
    ...prettyOptions,
    destination,
    customPrettifiers: {
      level: (_value, _key, log, { labelColorized }) => {
        const reqId = log && log.reqId ? `[${log.reqId}] ` : '';
        return `${reqId}${labelColorized}`;
      },
      reqId: () => undefined,
      ...(prettyOptions.customPrettifiers || {}),
    },
    destination: rollingStream,
  });
};
