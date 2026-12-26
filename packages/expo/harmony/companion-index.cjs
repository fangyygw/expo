// Workspace-only adapter. Published Expo gets the lockfile-backed reader from the CLI.
module.exports = (projectRoot) => {
  const path = require('node:path');
  const root = path.resolve(__dirname, '../../..');
  const local = path.join(root, 'tools/harmony/companion/local.cjs');
  if (require('node:fs').existsSync(local)) return require(local)(projectRoot);
};
