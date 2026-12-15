#!/usr/bin/env node

const { program } = require('./build');

program.parseAsync(process.argv).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
