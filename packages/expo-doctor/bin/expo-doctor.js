#!/usr/bin/env node

if (process.argv.includes('--harmony')) {
  require('node:child_process').execFileSync(
    process.execPath,
    [require.resolve('./harmony.cjs'), ...process.argv.slice(2)],
    { stdio: 'inherit' }
  );
} else require('../build/index.js');
