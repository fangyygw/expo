import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnURL,
} from '@expo-rnoh/expo-modules-core';
import { getLauncher, requireLauncher } from '@expo-rnoh/expo-dev-menu-interface';

const DEFAULT_METRO_BUNDLE: string = '/.expo/.virtual-metro-entry.bundle';
const DEFAULT_METRO_QUERY: string =
  '?platform=harmony&dev=true&minify=false&hot=true&transform.engine=hermes';

export function extractDevClientUrl(incoming: string): string | null {
  if (typeof incoming !== 'string') {
    return null;
  }
  const text = incoming.trim();
  const deepLinkMatch = new RegExp('^[a-zA-Z][a-zA-Z0-9+.-]*://expo-development-client/?\\?(.+)$').exec(text);
  if (!deepLinkMatch || !deepLinkMatch[1]) {
    return null;
  }
  const pairs = deepLinkMatch[1].split('&');
  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    if (pair.startsWith('url=')) {
      const encoded = pair.substring(4);
      if (encoded.length === 0) {
        return null;
      }
      try {
        const decoded = decodeURIComponent(encoded).trim();
        return decoded.length > 0 ? decoded : null;
      } catch (_error) {
        return null;
      }
    }
  }
  return null;
}

function formatMetroTarget(
  scheme: string,
  host: string,
  portText: string | undefined,
  rawPath: string | undefined,
  rawQuery: string | undefined
): string {
  if (portText !== undefined && portText.length > 0) {
    const port = Number(portText);
    if (Number.isNaN(port) || port < 1 || port > 65535) {
      throw new ExpoError(
        'ERR_DEV_SERVER_URL',
        '请输入有效的 Metro 地址，例如 http://127.0.0.1:8081 或 127.0.0.1:8081'
      );
    }
  }
  const bundlePath = rawPath !== undefined && rawPath.length > 0 && rawPath !== '/'
    ? rawPath
    : DEFAULT_METRO_BUNDLE;
  let query = DEFAULT_METRO_QUERY;
  if (rawQuery !== undefined && rawQuery.length > 0) {
    query = new RegExp('(?:^|[?&])platform=').test(rawQuery)
      ? rawQuery
      : rawQuery + '&platform=harmony';
  }
  const authority = portText !== undefined && portText.length > 0 ? host + ':' + portText : host;
  return scheme + authority + bundlePath + query;
}

export function metroURL(value: string): string {
  if (typeof value !== 'string') {
    throw new ExpoError(
      'ERR_DEV_SERVER_URL',
      '请输入有效的 Metro 地址，例如 http://127.0.0.1:8081 或 127.0.0.1:8081'
    );
  }
  const text = value.trim();
  if (text.length === 0 || new RegExp('\\s').test(text) || text.includes('..')) {
    throw new ExpoError(
      'ERR_DEV_SERVER_URL',
      '请输入有效的 Metro 地址，例如 http://127.0.0.1:8081 或 127.0.0.1:8081'
    );
  }
  const nested = extractDevClientUrl(text);
  if (nested !== null) {
    return metroURL(nested);
  }
  const httpMatch = new RegExp(
    '^(https?://)([a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?(/[^?#]*)?(\\?[^#]*)?$'
  ).exec(text);
  if (httpMatch) {
    return formatMetroTarget(httpMatch[1], httpMatch[2], httpMatch[3], httpMatch[4], httpMatch[5]);
  }
  const hostPortMatch = new RegExp(
    '^([a-zA-Z0-9.-]+):([0-9]{1,5})(/[^?#]*)?(\\?[^#]*)?$'
  ).exec(text);
  if (hostPortMatch) {
    return formatMetroTarget('http://', hostPortMatch[1], hostPortMatch[2], hostPortMatch[3], hostPortMatch[4]);
  }
  throw new ExpoError(
    'ERR_DEV_SERVER_URL',
    '请输入有效的 Metro 地址，例如 http://127.0.0.1:8081 或 127.0.0.1:8081'
  );
}

export function recentServers(context: common.UIAbilityContext): string[] {
  const store = preferences.getPreferencesSync(context, { name: 'expo-dev-launcher' });
  const servers = store.getSync('history', []) as string[];
  return servers.filter((s: string) => typeof s === 'string').slice(0, 5);
}

export async function rememberServer(context: common.UIAbilityContext, value: string): Promise<void> {
  const servers = recentServers(context).filter((s: string) => s !== value);
  servers.unshift(value);
  const store = preferences.getPreferencesSync(context, { name: 'expo-dev-launcher' });
  await store.put('history', servers.slice(0, 5));
  await store.flush();
}

export class DevLauncherModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevLauncher');
      OnURL((incoming: string) => {
        const extracted = extractDevClientUrl(incoming);
        if (extracted === null) {
          return;
        }
        const launcher = getLauncher(this.appContext.ability);
        if (!launcher) {
          return;
        }
        try {
          const target = metroURL(extracted);
          rememberServer(this.appContext.ability, target.split('?')[0]).catch(() => {});
          setTimeout(() => launcher.load(target), 10);
        } catch (_error) {
          // Ignore malformed dev-client deep links so normal app routing is unaffected.
        }
      });
      AsyncFunction('loadApp', async (args: Object[]): Promise<undefined> => {
        const target = metroURL(args[0] as string);
        const launcher = requireLauncher(this.appContext.ability);
        await rememberServer(this.appContext.ability, target.split('?')[0]);
        setTimeout(() => launcher.load(target), 10);
        return undefined;
      });
    });
  }
}
