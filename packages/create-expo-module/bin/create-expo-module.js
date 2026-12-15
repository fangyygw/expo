#!/usr/bin/env node

require('./harmony.cjs')
  .main(process.argv.slice(2))
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
