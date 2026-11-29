// Jest stand-in for a bundled sound or recording: an object naming its file, where jest-expo's
// default gives every asset the same number. Tests can then tell which file was played.
const { relative } = require('node:path');

module.exports = {
  process: (_source, filename, { config }) => ({
    code: `module.exports = { testUri: ${JSON.stringify(relative(config.rootDir, filename))} };`,
  }),
};
