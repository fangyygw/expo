// Repository entry point for the individual package harmony:build scripts.
const path = require('node:path');
const fs = require('node:fs');
// A direct pnpm pack/publish runs prepack from the package directory.
if (process.argv.includes('--module') && !process.argv.includes('--clean-only')) {
  const dir = process.cwd();
  const file = path.join(dir, 'package.json');
  if (fs.existsSync(file) && dir.startsWith(path.resolve(__dirname, '../../packages') + path.sep)) {
    const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
    const requested = process.argv[process.argv.indexOf('--module') + 1];
    if (pkg.harmony?.alias === requested && pkg.name === require('./bundled-versions.cjs').releaseName(requested)) {
      require('./bundled-versions.cjs').syncNativeRevision(dir, pkg.name, pkg.version);
    }
  }
}
if (!process.argv[2] || process.argv[2].startsWith('--')) {
  process.argv.splice(2, 0, path.resolve(__dirname, '../../apps/expo-example'));
}
require('../../packages/@expo/cli/src/run/harmony/build-library.cjs').main();
