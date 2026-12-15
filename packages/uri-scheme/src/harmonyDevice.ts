import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { CommandError, type Options } from './Options';

const exec = promisify(execFile);
export type OpenOptions = Pick<Options, 'uri' | 'device' | 'ability' | 'bundleName'> & {
  escapeUri?: boolean;
  projectRoot?: string;
  modulePath?: string;
};

// Keep scheme, path separators and fragments intact. In particular, do not turn
// :/// into :// or encode a percent escape twice.
export function escapeUri(uri: string): string {
  const encode = (text: string) => encodeURI(text).replace(/%25([a-f\d]{2})/gi, '%$1');
  const fragment = uri.indexOf('#');
  const input = fragment < 0 ? uri : uri.slice(0, fragment);
  const suffix = fragment < 0 ? '' : '#' + encode(uri.slice(fragment + 1));
  const query = input.indexOf('?');
  if (query < 0) return encode(input) + suffix;
  const pairs = Array.from(
    new URLSearchParams(input.slice(query + 1)),
    ([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)
  );
  return encode(input.slice(0, query)) + '?' + pairs.join('&') + suffix;
}

async function hdc(args: string[]) {
  try {
    const { stdout, stderr } = await exec('hdc', args, {
      encoding: 'utf8',
      timeout: 30000,
      windowsHide: true,
    });
    return (stdout + '\n' + stderr).trim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT')
      throw new CommandError(
        'Cannot find hdc. Add the HarmonyOS SDK toolchains directory to PATH.'
      );
    // Node's default execFile error contains the whole URI, including OAuth parameters.
    throw new CommandError(
      'hdc did not complete. Check the device connection and hdc list targets.'
    );
  }
}

export async function openAsync(options: OpenOptions): Promise<string> {
  const { bundleName, ability, device } = options;
  if (
    !options.uri ||
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:.+$/u.test(options.uri) ||
    /[\x00-\x1f\x7f]/.test(options.uri)
  )
    throw new CommandError('Provide a valid URI such as myapp://details.');
  if (ability && !bundleName)
    throw new CommandError('An explicit --ability requires --bundle-name or --package.');
  if (bundleName && !/^[A-Za-z][A-Za-z0-9._]*$/.test(bundleName))
    throw new CommandError('Invalid HarmonyOS bundle name.');
  if (ability && !/^[A-Za-z_][A-Za-z0-9._]*$/.test(ability))
    throw new CommandError('Invalid HarmonyOS ability name.');
  const uri = options.escapeUri === false ? options.uri : escapeUri(options.uri);
  const targets = (await hdc(['list', 'targets']))
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter((t) => /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(t));
  if (!targets.length)
    throw new CommandError('No HarmonyOS device connected. Check hdc list targets.');
  if (device && !targets.includes(device))
    throw new CommandError('Selected HarmonyOS device is not connected.');
  if (!device && targets.length !== 1)
    throw new CommandError('More than one HarmonyOS device connected. Pass --device <target>.');
  const args = ['-t', device ?? targets[0]!, 'shell', 'aa', 'start'];
  if (bundleName) args.push('-b', bundleName, '-a', ability ?? 'EntryAbility');
  args.push('-A', 'ohos.want.action.viewData', '-e', 'entity.system.browsable');
  // hdc forwards a command line to the device shell even with execFile on the host.
  args.push('-U', "'" + uri.replace(/'/g, "'\\''") + "'");
  const output = await hdc(args);
  if (!/^start ability successfully\.?\s*$/im.test(output)) {
    const code = output.match(/(?:error|code)\s*[:=]?\s*(\d{4,})/i)?.[1];
    throw new CommandError(
      'HarmonyOS did not open the URI' +
        (code ? ' (code ' + code + ')' : '') +
        '. Check that the scheme is registered and reinstall the rebuilt HAP.'
    );
  }
  return 'start ability successfully';
}
