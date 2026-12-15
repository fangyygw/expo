#!/usr/bin/env node
const args = process.argv.slice(2);
if (
  args.includes('--platform=harmony') ||
  args.some((arg, i) => ['--platform', '-p'].includes(arg) && args[i + 1] === 'harmony')
) {
  const { buildHap } = require(
    require.resolve('@expo/cli/harmony', {
      paths: [
        process.cwd(),
        require('node:path').dirname(
          require.resolve('expo/package.json', { paths: [process.cwd()] })
        ),
      ],
    })
  );
  console.log(require('./harmony.cjs').generate(process.cwd(), buildHap));
} else require('../build/cli/index.js');
