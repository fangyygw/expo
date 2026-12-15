// Ship the Node builders and native templates alongside the compiled command.
// The installed CLI must never need the Expo workspace or a second tools package.
const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '../src/run/harmony');
const destination = path.resolve(__dirname, '../build/src/run/harmony');

module.exports = function prepareHarmony() {
  fs.mkdirSync(destination, { recursive: true });
  for (const file of fs.readdirSync(source)) {
    if (file.endsWith('.cjs') && file !== 'host-template.cjs') {
      fs.copyFileSync(path.join(source, file), path.join(destination, file));
    }
  }
  fs.cpSync(path.join(source, 'library'), path.join(destination, 'library'), { recursive: true });
  require('../src/run/harmony/host-template.cjs').copyHostTemplates(destination);
  // The old command was a flat file. Do not leave it next to the new directory on rebuild.
  for (const suffix of ['.js', '.js.map']) {
    fs.rmSync(destination + suffix, { force: true });
  }
};
