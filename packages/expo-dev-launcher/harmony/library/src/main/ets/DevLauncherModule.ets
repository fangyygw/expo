import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { requireLauncher, getLauncher } from '@expo-rnoh/expo-dev-menu-interface';

export function metroURL(value: string): string {
  const text = value.trim();
  const match = /^(https?:\/\/)?([a-zA-Z0-9.-]+)(?::([0-9]{1,5}))?(\/[a-zA-Z0-9_./-]*\.bundle|\/)?$/.exec(text);
  if (!match || text.includes('..') || (match[3] && (Number(match[3]) < 1 || Number(match[3]) > 65535))) {
    throw new ExpoError('ERR_DEV_SERVER_URL', '请输入 Metro 主机和端口，例如 127.0.0.1:8081');
  }
  const bundle = match[4] && match[4] !== '/' ? match[4] : '/.expo/.virtual-metro-entry.bundle';
  return (match[1] ?? 'http://') + match[2] + ':' + (match[3] ?? '8081') + bundle +
    '?platform=harmony&dev=true&minify=false&hot=true&transform.engine=hermes';
}

export function recentServers(context: common.UIAbilityContext): string[] {
  const store = preferences.getPreferencesSync(context, { name: 'expo-dev-launcher' });
  const servers = store.getSync('history', []) as string[];
  return servers.filter((s: string) => typeof s === 'string').slice(0, 5);
}

export async function rememberServer(context: common.UIAbilityContext, value: string): Promise<void> {
  const servers = recentServers(context).filter((s: string) => s !== value);
  servers.unshift(value);
  const store = preferences.getPreferencesSync(context, {name:'expo-dev-launcher'});
  await store.put('history', servers.slice(0, 5));
  await store.flush();
}

export class DevLauncherModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevLauncher');
      Function('isAvailable', () => getLauncher(this.appContext.ability) !== undefined);
      AsyncFunction('getRecentApps', async (): Promise<string[]> => {
        requireLauncher(this.appContext.ability);
        return recentServers(this.appContext.ability);
      });
      AsyncFunction('loadApp', async (args: Object[]): Promise<undefined> => {
        const launcher = requireLauncher(this.appContext.ability);
        const target = metroURL(args[0] as string);
        await rememberServer(this.appContext.ability, target.split('?')[0]);
        setTimeout(() => launcher.load(target), 10);
        return undefined;
      });
    });
  }
}
