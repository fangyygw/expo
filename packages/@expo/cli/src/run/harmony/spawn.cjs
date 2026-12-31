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

function findDevEcoSdkFromPath(env = process.env, platform = process.platform) {
  const pathVar = env.PATH || env.Path || '';
  if (!pathVar) return undefined;
  const sep = platform === 'win32' ? ';' : ':';
  const toolNames =
    platform === 'win32'
      ? ['hvigorw.bat', 'hvigorw.cmd', 'hvigorw', 'ohpm.bat', 'ohpm.cmd', 'ohpm']
      : ['hvigorw', 'ohpm'];
  for (const rawEntry of pathVar.split(sep)) {
    const entry = rawEntry.trim().replace(/^"(.*)"$/, '$1');
    if (!entry) continue;
    for (const tool of toolNames) {
      const toolPath = path.join(entry, tool);
      if (!fs.statSync(toolPath, { throwIfNoEntry: false })?.isFile()) continue;
      // DevEco Studio bundles tools under <root>/tools/{hvigor,ohpm}/bin and SDK under <root>/sdk.
      for (const rel of ['../../..', '../..']) {
        const candidate = path.resolve(entry, rel, 'sdk');
        if (fs.statSync(path.join(candidate, 'default'), { throwIfNoEntry: false })?.isDirectory()) {
          return candidate;
        }
      }
    }
  }
  return undefined;
}

function resolveDevEcoSdkHome(env = process.env, platform = process.platform) {
  if (env.DEVECO_SDK_HOME) return env.DEVECO_SDK_HOME;
  if (env.HARMONYOS_SDK_HOME) return env.HARMONYOS_SDK_HOME;
  const fromPath = findDevEcoSdkFromPath(env, platform);
  if (fromPath) return fromPath;
  if (platform === 'darwin') return '/Applications/DevEco-Studio.app/Contents/sdk';
  const candidates =
    platform === 'win32'
      ? [
          env.ProgramFiles && path.join(env.ProgramFiles, 'Huawei', 'DevEco Studio', 'sdk'),
          env['ProgramFiles(x86)'] &&
            path.join(env['ProgramFiles(x86)'], 'Huawei', 'DevEco Studio', 'sdk'),
          env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Huawei', 'Sdk'),
          path.join(os.homedir(), 'Huawei', 'Sdk'),
        ]
      : [
          path.join(os.homedir(), 'DevEco-Studio', 'sdk'),
          '/opt/deveco-studio/sdk',
          path.join(os.homedir(), 'Huawei', 'Sdk'),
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
