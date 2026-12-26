const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const tar = require('tar');
function write(dir, file, value) {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), JSON.stringify(value, null, 2) + '\n');
}
function copy(from, dest) {
  if (!fs.existsSync(from)) throw new Error('Missing build input ' + from);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(from, dest, {
    recursive: true,
    preserveTimestamps: true,
    filter: (file) =>
      !fs.lstatSync(file).isSymbolicLink() &&
      !/^(node_modules|oh_modules|__tests__|__mocks__|\.hvigor|\.DS_Store|signing|local.properties|BuildProfile.ets)$|\.(p12|p7b|jks|keystore|hap|tsbuildinfo)$/.test(
        path.basename(file)
      ),
  });
}
function artifact(dir, output) {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const file = manifest.name.replace(/^@/, '').replace('/', '-') + '-' + manifest.version + '.tgz';
  const dest = path.join(output, file);
  // npm pack would filter the official package again (including its nested template archive).
  const files = fs
    .readdirSync(dir, { recursive: true })
    .filter((f) => fs.statSync(path.join(dir, f)).isFile())
    .sort()
    .map((f) => 'package/' + f);
  tar.create(
    { file: dest, cwd: path.dirname(dir), sync: true, portable: true, noMtime: true, gzip: true },
    files
  );
  const integrity =
    'sha512-' + crypto.createHash('sha512').update(fs.readFileSync(dest)).digest('base64');
  return { file, integrity, manifest };
}
module.exports = { copy, write, artifact };
