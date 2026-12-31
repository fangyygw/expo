#!/usr/bin/env node
'use strict';

// Have to force color support — logs wouldn't have colors when spawned by another process.
// It must be set before `supports-color` (`chalk` dependency) module is imported.
process.env.FORCE_COLOR = 'true';

const rawArgs = process.argv.slice(2);
const upstream = rawArgs.includes('--upstream');

if (rawArgs.includes('--harmony') && !upstream) {
  require('./harmony.cjs')
    .main(rawArgs)
    .catch((error) => {
      console.error(error?.message || String(error));
      process.exitCode = 1;
    });
} else {
  if (upstream) {
    process.argv = [process.argv[0], process.argv[1], ...rawArgs.filter((a) => a !== '--upstream')];
  }
  require('../build');
}
