// Shared Windows-safe subprocess and DevEco SDK discovery helpers.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function quoteCmdArg(value) {
  const str = String(value);
  if (!str.length) return '""';
  if (!/[\s"&|<>^()%!]/.test(str)) return str;
  return '"' + str.replace(/"/g, '""') + '"';
}

function execToolSync(exec, command, args = [], options = {}) {
  if (process.platform !== 'win32' || exec !== execFileSync) {
    return exec(command, args, options);
  }
  if (
    command === 'npm' &&
    process.env.npm_execpath &&
    /\.(?:c|m)?js$/i.test(process.env.npm_execpath) &&
    fs.statSync(process.env.npm_execpath, { throwIfNoEntry: false })?.isFile()
  ) {
    return execFileSync(process.execPath, [process.env.npm_execpath, ...args], options);
  }
  if (/\.(?:exe|com)$/i.test(command)) {
    return execFileSync(command, args, options);
  }
  const cmdLine = [command, ...args].map(quoteCmdArg).join(' ');
  return execFileSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', cmdLine], {
    ...options,
    windowsVerbatimArguments: true,
  });
}

function resolveDevEcoSdkHome(env = process.env) {
  if (env.DEVECO_SDK_HOME) return env.DEVECO_SDK_HOME;
  if (env.HARMONYOS_SDK_HOME) return env.HARMONYOS_SDK_HOME;
  if (process.platform === 'darwin') return '/Applications/DevEco-Studio.app/Contents/sdk';
  const candidates =
    process.platform === 'win32'
      ? [
          env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Huawei', 'Sdk'),
          env.ProgramFiles && path.join(env.ProgramFiles, 'Huawei', 'DevEco Studio', 'sdk'),
          path.join(os.homedir(), 'Huawei', 'Sdk'),
        ]
      : [
          path.join(os.homedir(), 'Huawei', 'Sdk'),
          path.join(os.homedir(), 'DevEco-Studio', 'sdk'),
          '/opt/deveco-studio/sdk',
        ];
  for (const candidate of candidates) {
    if (candidate && fs.statSync(candidate, { throwIfNoEntry: false })?.isDirectory()) {
      return candidate;
    }
  }
  return undefined;
}

function withDevEcoSdkEnv(env = process.env) {
  const sdkHome = resolveDevEcoSdkHome(env);
  return sdkHome ? { ...env, DEVECO_SDK_HOME: sdkHome } : { ...env };
}

module.exports = { execToolSync, resolveDevEcoSdkHome, withDevEcoSdkEnv };
