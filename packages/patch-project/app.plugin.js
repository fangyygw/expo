const original = require('./build/withPatchPlugin');
module.exports = (config, options) => original.default(config, options);
