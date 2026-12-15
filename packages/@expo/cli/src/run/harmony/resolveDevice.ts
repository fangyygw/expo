import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { getHarmonyPortAsync } from './freePort';
import { CommandError } from '../../utils/errors';
import { selectAsync } from '../../utils/prompts';

type Device = { id: string; emulator: boolean };
type VirtualDevice = { name: string; running: boolean; port?: number; api: number; phone: boolean };
const managerHint =
  'Open DevEco Studio > Device Manager and create or start a HarmonyOS phone emulator.';

function emulatorProgram() {
  const binary = process.platform === 'win32' ? 'Emulator.exe' : 'Emulator';
  const homes = [
    process.env.DEVECO_STUDIO_HOME,
    process.env.DEVECO_SDK_HOME && path.dirname(process.env.DEVECO_SDK_HOME),
    process.env.HARMONYOS_SDK_HOME && path.dirname(process.env.HARMONYOS_SDK_HOME),
    '/Applications/DevEco-Studio.app/Contents',
    path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Huawei', 'DevEco Studio'),
    '/opt/DevEco-Studio',
  ];
  const candidates = homes
    .filter((home): home is string => !!home)
    .flatMap((home) =>
      [home, path.join(home, 'Contents')].map((dir) => path.join(dir, 'tools', 'emulator', binary))
    );
  // An Android emulator executable may also be on PATH on case-insensitive systems.
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (path.isAbsolute(dir) && fs.existsSync(path.join(dir, 'emulator.json'))) {
      candidates.push(path.join(dir, binary));
    }
  }
  return candidates.find((candidate) => fs.existsSync(candidate));
}

export function parseVirtualDevices(output: string): VirtualDevice[] {
  const devices = JSON.parse(output.trim());
  return devices
    .filter(
      (device: Record<string, unknown>) =>
        typeof device.name === 'string' &&
        device.name.length &&
        !device.name.startsWith('-') &&
        (!device['hw.cpu.arch'] ||
          ['arm64', 'aarch64', 'arm64-v8a'].includes(String(device['hw.cpu.arch'])))
    )
    .map((device: Record<string, unknown>) => ({
      name: String(device.name),
      running: String(device.isRunning) === 'true',
      port: Number(device['hw.hdc.port']) || undefined,
      api: Number(device['os.apiVersion']) || 0,
      phone: device.deviceType === 'phone',
    }))
    .filter((device: VirtualDevice) => !device.api || device.api >= 21)
    .sort(
      (a: VirtualDevice, b: VirtualDevice) => Number(b.phone) - Number(a.phone) || b.api - a.api
    );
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
    result.push({ id, emulator });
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
        return { id, emulator: true };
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
  const program = emulatorProgram();
  let available: VirtualDevice[] = [];
  if (program) {
    try {
      available = parseVirtualDevices(
        execFileSync(program, ['-list', '-details'], {
          cwd: path.dirname(program),
          encoding: 'utf8',
          timeout: 15000,
          stdio: ['ignore', 'pipe', 'pipe'],
        })
      );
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
  if (!choices.length)
    throw new CommandError(
      'NO_DEVICE',
      'No HarmonyOS device or compatible ARM64 emulator found. ' + managerHint
    );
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
