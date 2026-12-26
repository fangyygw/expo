// An SDK patch may replace a previous port of the same upstream release only.
// This file is also used by the script that builds the templates and npm metadata.
const { scopeOf } = require('./sdk-names.cjs');
const revision = /^(\d+\.\d+\.\d+)-oh\.([1-9]\d*)$/;
const companion = /^\d+\.\d+\.\d+-companion\.[1-9]\d*$/;

function compatibleRevision(actual, minimum) {
  if (companion.test(minimum)) return actual === minimum;
  const a = revision.exec(actual);
  const b = revision.exec(minimum);
  return !!a && !!b && a[1] === b[1] && BigInt(a[2]) >= BigInt(b[2]);
}

function revisionRange(minimum) {
  const match = revision.exec(minimum);
  if (!match) throw new Error('Invalid SDK revision ' + minimum);
  return '>=' + minimum + ' <' + match[1];
}

function revisionAlias(target, minimum) {
  return 'npm:' + target + '@' + revisionRange(minimum);
}

function parseHarmonyAlias(input) {
  // A companion catalog pins every tarball. Never widen it to an -oh range.
  const pinned = input?.match(/^npm:(@[^@]+)@([^@]+)$/);
  if (pinned && scopeOf(pinned[1]) && companion.test(pinned[2])) return { target: pinned[1], version: pinned[2] };
  const match = input?.match(
    /^npm:(@[^@]+|create-expo(?:-module|-nightly)?-oh)@((?:~|>=)?(\d+\.\d+\.\d+-oh\.[1-9]\d*)(?: <\d+\.\d+\.\d+)?)$/
  );
  if (!match || (match[1].startsWith('@') && !scopeOf(match[1]))) return;
  const [, target, spec, version] = match;
  if (spec !== version && spec !== '~' + version && spec !== revisionRange(version)) return;
  return { target, version };
}

module.exports = { compatibleRevision, revisionRange, revisionAlias, parseHarmonyAlias };
