#!/usr/bin/env node
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function defaultSdkPath() {
  if (process.platform === 'darwin') return '/Applications/DevEco-Studio.app/Contents/sdk';
  if (process.platform === 'win32') return 'C:\\Program Files\\Huawei\\DevEco Studio\\sdk';
  return path.join(os.homedir(), 'DevEco-Studio', 'sdk');
}

function inspect(project = process.cwd()) {
  const root = path.resolve(project);
  if (!fs.existsSync(root)) {
    throw new Error('Project directory does not exist: ' + root);
  }
  const sdk =
    process.env.DEVECO_SDK_HOME ||
    process.env.HOS_SDK_HOME ||
    process.env.HARMONYOS_SDK_HOME ||
    defaultSdkPath();
  const tools = {};
  const probeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-harmony-probe-'));
  try {
    for (const [name, flag] of [
      ['hdc', '-v'],
      ['hvigorw', '--version'],
      ['ohpm', '--version'],
      ['java', '-version'],
    ]) {
      const p = spawnSync(name, [flag], {
        cwd: probeDir,
        encoding: 'utf8',
        timeout: 15000,
        shell: process.platform === 'win32',
        env: { ...process.env, DEVECO_SDK_HOME: sdk },
      });
      tools[name] =
        p.status === 0
          ? (p.stdout || p.stderr)
              .replace(/\x1b\[[0-9;]*m/g, '')
              .trim()
              .split('\n')[0]
          : null;
    }
  } finally {
    fs.rmSync(probeDir, { recursive: true, force: true });
  }
  const packages = {};
  const paths = [root];
  let runtime;
  let companionMode = false;
  try {
    const expo = path.dirname(require.resolve('expo/package.json', { paths: [root] }));
    paths.push(expo);
    companionMode =
      fs.existsSync(path.join(expo, 'harmony/catalog.json')) ||
      fs.existsSync(path.join(expo, 'harmony/companion-index.cjs'));
    const cache = path.join(root, '.expo/harmony');
    const index = path.join(cache, 'resolution.json');
    if (fs.existsSync(index)) {
      const active = JSON.parse(fs.readFileSync(index, 'utf8'));
      const folder = fs.realpathSync(cache);
      if (
        active.sources?.expo === expo &&
        (active.schema === 2
          ? active.root === path.dirname(folder)
          : path.dirname(active.root) === folder)
      )
        runtime = active.root;
    }
  } catch {
    // An incomplete project should still have a readable diagnostic report.
  }
  for (const name of [
    'react-native',
    '@react-native-oh/react-native-harmony',
    'expo',
    'expo-modules-core',
  ]) {
    try {
      const pkg = JSON.parse(
        fs.readFileSync(
          require.resolve(name + '/package.json', {
            paths: runtime && name.startsWith('@react-native-oh/') ? [runtime, ...paths] : paths,
          }),
          'utf8'
        )
      );
      packages[name] = { name: pkg.name, version: pkg.version };
    } catch {
      packages[name] = null;
    }
  }
  return {
    host: process.platform,
    arch: process.arch,
    node: process.version,
    sdk: fs.existsSync(sdk) ? sdk : null,
    companionMode,
    tools,
    packages,
  };
}
module.exports = { inspect };
if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => a !== '--harmony');
  if (args.includes('--help') || args.includes('-h')) {
    console.log('expo-env-info --harmony [project]');
  } else if (args.includes('--version') || args.includes('-v') || args.includes('-V')) {
    console.log(require('../package.json').version);
  } else {
    try {
      console.log(JSON.stringify(inspect(args[0]), null, 2));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
