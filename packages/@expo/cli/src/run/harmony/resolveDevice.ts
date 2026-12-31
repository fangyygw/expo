import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { getHarmonyPortAsync } from './freePort';
import { CommandError } from '../../utils/errors';
import { selectAsync } from '../../utils/prompts';

export type HarmonyAbi = 'arm64-v8a' | 'x86_64';
type Device = { id: string; emulator: boolean; abi?: HarmonyAbi };
type VirtualDevice = {
  name: string;
  running: boolean;
  port?: number;
  api: number;
  phone: boolean;
  abi: HarmonyAbi;
};
const managerHint =
  'Open DevEco Studio > Device Manager and create or start a HarmonyOS phone emulator.';

export function normalizeHarmonyAbi(value?: string): HarmonyAbi | undefined {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return undefined;
  if (['arm64', 'aarch64', 'arm64-v8a'].includes(normalized)) return 'arm64-v8a';
  if (['x86_64', 'x64', 'amd64', 'x86'].includes(normalized)) return 'x86_64';
  return undefined;
}

export function hostEmulatorAbi(
  hostArch: string = process.arch,
  env: NodeJS.ProcessEnv = process.env
): HarmonyAbi {
  const effective =
    hostArch === 'ia32' && env.PROCESSOR_ARCHITEW6432 ? env.PROCESSOR_ARCHITEW6432 : hostArch;
  const normalized = effective.trim().toLowerCase();
  if (['x64', 'x86_64', 'amd64'].includes(normalized)) return 'x86_64';
  return 'arm64-v8a';
}

function parseAbiList(output?: string): HarmonyAbi | undefined {
  if (!output) return undefined;
  for (const entry of output.split(/[,\s]+/)) {
    const abi = normalizeHarmonyAbi(entry);
    if (abi) return abi;
  }
  return undefined;
}

export function emulatorProgram(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform
) {
  const binary = platform === 'win32' ? 'Emulator.exe' : 'Emulator';
  const sep = platform === 'win32' ? ';' : ':';
  const homes: string[] = [];
  const addHome = (candidate?: string) => {
    if (candidate && !homes.includes(candidate)) homes.push(candidate);
  };
  addHome(env.DEVECO_STUDIO_HOME);
  for (const sdkHome of [env.DEVECO_SDK_HOME, env.HARMONYOS_SDK_HOME]) {
    if (!sdkHome) continue;
    addHome(path.dirname(sdkHome));
    addHome(path.resolve(sdkHome, '../..'));
  }

  const directCandidates: string[] = [];
  const pathVar = env.PATH ?? env.Path ?? '';
  const hvigorTools =
    platform === 'win32'
      ? ['hvigorw.bat', 'hvigorw.cmd', 'hvigorw', 'ohpm.bat', 'ohpm.cmd', 'ohpm']
      : ['hvigorw', 'ohpm'];
  const hdcTools = platform === 'win32' ? ['hdc.exe', 'hdc'] : ['hdc'];
  for (const rawDir of pathVar.split(sep)) {
    const dir = rawDir.trim().replace(/^"(.*)"$/, '$1');
    if (!dir) continue;
    // An Android emulator executable may also be on PATH on case-insensitive systems.
    if (fs.existsSync(path.join(dir, 'emulator.json'))) {
      directCandidates.push(path.join(dir, binary));
    }
    if (hvigorTools.some((tool) => fs.existsSync(path.join(dir, tool)))) {
      addHome(path.resolve(dir, '../../..'));
      addHome(path.resolve(dir, '../..'));
    }
    if (hdcTools.some((tool) => fs.existsSync(path.join(dir, tool)))) {
      addHome(path.resolve(dir, '../../../..'));
      addHome(path.resolve(dir, '../../..'));
    }
  }

  if (platform === 'darwin') {
    addHome('/Applications/DevEco-Studio.app/Contents');
  } else if (platform === 'win32') {
    addHome(path.join(env.ProgramFiles ?? 'C:\\Program Files', 'Huawei', 'DevEco Studio'));
    if (env['ProgramFiles(x86)']) {
      addHome(path.join(env['ProgramFiles(x86)'], 'Huawei', 'DevEco Studio'));
    }
    if (env.LOCALAPPDATA) {
      addHome(path.join(env.LOCALAPPDATA, 'Huawei', 'DevEco Studio'));
    }
  } else {
    addHome('/opt/DevEco-Studio');
    addHome('/opt/deveco-studio');
  }

  const candidates = [
    ...homes.flatMap((home) =>
      [home, path.join(home, 'Contents')].map((dir) => path.join(dir, 'tools', 'emulator', binary))
    ),
    ...directCandidates,
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

function parseRawVirtualDevices(
  output: string,
  expectedAbi: HarmonyAbi
): { all: (VirtualDevice & { rawArch?: string })[]; compatible: VirtualDevice[] } {
  const devices = JSON.parse(output.trim());
  const all = (Array.isArray(devices) ? devices : [])
    .filter(
      (device: Record<string, unknown>) =>
        typeof device.name === 'string' && device.name.length && !device.name.startsWith('-')
    )
    .map((device: Record<string, unknown>) => {
      const rawArch = device['hw.cpu.arch'] ? String(device['hw.cpu.arch']) : undefined;
      const abi = rawArch ? normalizeHarmonyAbi(rawArch) : expectedAbi;
      return {
        name: String(device.name),
        running: String(device.isRunning) === 'true',
        port: Number(device['hw.hdc.port']) || undefined,
        api: Number(device['os.apiVersion']) || 0,
        phone: device.deviceType === 'phone',
        abi: abi ?? expectedAbi,
        rawArch,
        archMatched: abi === expectedAbi,
      };
    });
  const compatible = all
    .filter((device) => device.archMatched && (!device.api || device.api >= 21))
    .map(({ rawArch: _rawArch, archMatched: _archMatched, ...device }) => device)
    .sort(
      (a: VirtualDevice, b: VirtualDevice) => Number(b.phone) - Number(a.phone) || b.api - a.api
    );
  return { all, compatible };
}

export function parseVirtualDevices(
  output: string,
  hostArch: string = process.arch,
  env: NodeJS.ProcessEnv = process.env
): VirtualDevice[] {
  return parseRawVirtualDevices(output, hostEmulatorAbi(hostArch, env)).compatible;
}

function devices() {
  let output: string;
  try {
    output = execFileSync('hdc', ['list', 'targets', '-v'], { encoding: 'utf8', timeout: 10000 });
  } catch {
    throw new CommandError(
      'HDC',
      'Cannot run hdc. Add the HarmonyOS SDK toolchains directory to PATH.'
    );
  }
  if (/^\s*\[Fail\]/i.test(output))
    throw new CommandError('HDC', 'hdc could not list devices. Run hdc list targets -v.');
  const result: Device[] = [];
  for (const line of output.trim().split(/\r?\n/)) {
    const [id, transport, status] = line.trim().split(/\s+/);
    if (!id || id.startsWith('[') || (status && status !== 'Connected')) continue;
    let emulator = false;
    if (transport !== 'USB' && /^(127\.0\.0\.1|localhost):\d+$/.test(id)) {
      try {
        emulator = query(id, 'const.product.model').toLowerCase() === 'emulator';
      } catch {
        continue;
      }
    }
    let abi: HarmonyAbi | undefined;
    if (emulator) {
      try {
        abi = parseAbiList(query(id, 'const.product.cpu.abilist'));
      } catch {
        // Older mocks or transient shell failures fall back to default ABI.
      }
    }
    result.push({ id, emulator, ...(abi && abi !== 'arm64-v8a' ? { abi } : {}) });
  }
  return result;
}

function query(id: string, key: string) {
  return execFileSync('hdc', ['-t', id, 'shell', 'param', 'get', key], {
    encoding: 'utf8',
    timeout: 3500,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

async function boot(program: string, device: VirtualDevice): Promise<Device> {
  const port = await getHarmonyPortAsync(10000);
  if (port > 16555)
    throw new CommandError('NO_PORT_FOUND', 'No free port for the HarmonyOS emulator.');
  const id = '127.0.0.1:' + port;
  console.log('› Starting HarmonyOS emulator ' + device.name);
  const child = spawn(program, ['-hvd', device.name, '-hdcPort', String(port)], {
    cwd: path.dirname(program),
    detached: true,
    stdio: 'ignore',
  });
  let launchError = false;
  child.once('error', () => {
    launchError = true;
  });
  child.unref();
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    if (launchError || (child.exitCode != null && child.exitCode !== 0)) break;
    await delay(1000);
    try {
      if (
        query(id, 'bootevent.boot.completed') === 'true' &&
        query(id, 'const.product.model').toLowerCase() === 'emulator'
      ) {
        let abi: HarmonyAbi = device.abi;
        try {
          abi = parseAbiList(query(id, 'const.product.cpu.abilist')) ?? abi;
        } catch {
          // Keep the ABI reported by Emulator -list -details.
        }
        return { id, emulator: true, ...(abi !== 'arm64-v8a' ? { abi } : {}) };
      }
    } catch {
      // hdc cannot address the new instance until the system services are up.
    }
  }
  throw new CommandError('EMULATOR_BOOT', 'Could not boot ' + device.name + '. ' + managerHint);
}

export async function resolveDeviceAsync(
  request?: boolean | string,
  emulatorOnly = false
): Promise<Device> {
  const connected = devices().filter((d) => !emulatorOnly || d.emulator);
  const exact = connected.find((d) => d.id === request);
  if (exact) return exact;
  const physical = connected.filter((d) => !d.emulator);
  const virtual = connected.filter((d) => d.emulator);
  const preferred = physical.length ? physical : virtual;
  if (!request && preferred.length === 1) return preferred[0]!;
  if (!request && preferred.length > 1 && !process.stdin.isTTY) {
    throw new CommandError(
      'MULTIPLE_DEVICES',
      'Several HarmonyOS devices are connected. Select one with --device <hdc ID>.'
    );
  }
  const expectedAbi = hostEmulatorAbi();
  const program = emulatorProgram();
  let available: VirtualDevice[] = [];
  let allVirtualDevices: (VirtualDevice & { rawArch?: string })[] = [];
  if (program) {
    try {
      const parsed = parseRawVirtualDevices(
        execFileSync(program, ['-list', '-details'], {
          cwd: path.dirname(program),
          encoding: 'utf8',
          timeout: 15000,
          stdio: ['ignore', 'pipe', 'pipe'],
        }),
        expectedAbi
      );
      allVirtualDevices = parsed.all;
      available = parsed.compatible;
    } catch {
      if (!connected.length)
        throw new CommandError('EMULATOR_LIST', 'Cannot list HarmonyOS emulators. ' + managerHint);
    }
  }
  const running = available.filter((d) => d.running);
  const choices = connected.map((device) => {
    const instance = device.emulator
      ? (running.find((d) => d.port && device.id.endsWith(':' + d.port)) ??
        (running.length === 1 && virtual.length === 1 ? running[0] : undefined))
      : undefined;
    return {
      title: instance?.name ?? device.id,
      value: device.id,
      description: device.emulator ? 'Emulator' : 'Device',
    };
  });
  for (const d of available.filter((d) => !d.running))
    choices.push({ title: d.name, value: d.name, description: 'Start emulator' });
  if (!choices.length) {
    if (!program) {
      throw new CommandError(
        'NO_DEVICE',
        'No HarmonyOS device found and DevEco Studio Emulator could not be located. Set DEVECO_STUDIO_HOME or ' +
          managerHint
      );
    }
    if (allVirtualDevices.length) {
      const summary = allVirtualDevices
        .map((d) => `${d.name} (API ${d.api || 'unknown'}, ${d.rawArch ?? d.abi})`)
        .join(', ');
      throw new CommandError(
        'NO_DEVICE',
        `No compatible HarmonyOS emulator found (requires API 21+ and ${expectedAbi}). Found: ${summary}. ` +
          managerHint
      );
    }
    throw new CommandError(
      'NO_DEVICE',
      `No HarmonyOS device or compatible ${expectedAbi} emulator found. ` + managerHint
    );
  }
  const selected =
    typeof request === 'string'
      ? request
      : request || preferred.length > 1
        ? await selectAsync('Select a HarmonyOS device', choices)
        : choices[0]!.value;
  const chosen = choices.find((c) => c.value === selected || c.title === selected);
  const active = connected.find((d) => d.id === chosen?.value);
  if (active) return active;
  const instance = available.find((d) => !d.running && d.name === chosen?.value);
  if (instance && program) return boot(program, instance);
  throw new CommandError(
    'NO_DEVICE',
    'Device unavailable. Use --device to select a connected device or an installed emulator.'
  );
}
