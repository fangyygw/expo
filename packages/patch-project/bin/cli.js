#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const hasHelp = args.includes('--help') || args.includes('-h');
const hasClean = args.includes('--clean');
const platformIdx = args.findIndex((a) => a === '--platform' || a === '-p');
const platformEq = args.find((a) => a.startsWith('--platform='));
const platform = platformEq
  ? platformEq.slice('--platform='.length)
  : platformIdx >= 0
    ? args[platformIdx + 1]
    : undefined;

const positional = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--platform' || a === '-p' || a === '--template') {
    i += 1;
    continue;
  }
  if (!a.startsWith('-')) positional.push(a);
}
const projectRoot = path.resolve(positional[0] || '.');

function runHarmonyPatch() {
  const { buildHap } = require(
    require.resolve('@expo/cli/harmony', {
      paths: [
        projectRoot,
        path.dirname(require.resolve('expo/package.json', { paths: [projectRoot] })),
      ],
    })
  );
  const patch = require('./harmony.cjs').generate(projectRoot, buildHap, { clean: hasClean });
  if (patch) console.log(patch);
}

if (!hasHelp && platform === 'harmony') {
  runHarmonyPatch();
} else {
  if (!hasHelp && (!platform || platform === 'all') && fs.existsSync(path.join(projectRoot, 'harmony'))) {
    try {
      runHarmonyPatch();
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  }
  require('../build/cli/index.js');
}
