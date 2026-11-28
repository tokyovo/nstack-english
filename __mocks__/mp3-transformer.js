// Jest: a bundled .mp3 becomes its file name, so a test can tell which clip was played
// (jest-expo turns every asset into the same number).
const { basename } = require('node:path');

module.exports = {
  process: (_source, filename) => ({ code: `module.exports = ${JSON.stringify(basename(filename))};` }),
};
