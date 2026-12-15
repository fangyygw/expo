// Only the root templates are edited. Regenerate the bundled snapshot on each build.
const fs = require('node:fs');
const path = require('node:path');
const { prepareAssets } = require('../../../tools/harmony/templates.cjs');
const out = path.resolve(__dirname, '../build/harmony');
// Discard old hashed ncc chunks after a module graph change.
if (process.argv.includes('--clean')) {
  const build = path.dirname(out);
  if (fs.existsSync(build))
    for (const file of fs.readdirSync(build)) {
      if (/^\d+\.index\.js(\.map)?$/.test(file)) fs.unlinkSync(path.join(build, file));
    }
  process.exit(0);
}
fs.rmSync(out, { recursive: true, force: true });
prepareAssets(out, process.env.EXPO_HARMONY_NPM_SCOPE);
