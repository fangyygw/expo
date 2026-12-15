// Used by the repository's device checks. Applications use expo build:harmony.
const path = require('node:path');
const builder = require('../../packages/@expo/cli/src/run/harmony/build-hap.cjs');
if (require.main === module) {
  builder.buildHap(path.resolve(process.argv[2] || process.cwd()), process.argv.slice(3));
}
module.exports = builder;
