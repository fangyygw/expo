#!/usr/bin/env node
// Use the supplied SDK snapshot: a React Native nightly alone has no matching RNOH ABI.
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const args = process.argv.slice(2);
if (args.includes('--help'))
  console.log(
    'create-expo-nightly-oh <project> --sdk-dir <HarmonyOS SDK snapshot> [create-expo options]'
  );
else {
  const index = args.indexOf('--sdk-dir');
  const sdk = index < 0 ? process.env.EXPO_HARMONY_SDK_DIR : args[index + 1];
  if (!sdk) throw new Error('Provide a matched HarmonyOS SDK snapshot using --sdk-dir');
  if (index >= 0) args.splice(index, 2);
  execFileSync(process.execPath, [path.resolve(sdk, 'create-expo.cjs'), ...args], {
    stdio: 'inherit',
  });
}
