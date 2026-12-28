import { preferences } from '@kit.ArkData';
import {
  AsyncFunction,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

import { MenuItem, checkedItems, getLauncher } from '@expo-rnoh/expo-dev-menu-interface';

export class DevMenuModule extends Module {
  private items: MenuItem[] = [];

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevMenu');
      OnCreate(() => {
        const store = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-dev-menu' });
        const showFab = store.getSync('showFloatingActionButton', true) as boolean;
        const showsAtLaunch = store.getSync('showsAtLaunch', false) as boolean;
        const debugEnabled =
          AppStorage.get<boolean>('ExpoDevDebugEnabled') === true ||
          getLauncher(this.appContext.ability) !== undefined;
        AppStorage.setOrCreate<boolean>('ExpoDevMenuAvailable', true);
        AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', showFab);
        AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', '[]');
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', debugEnabled && showsAtLaunch);
      });
      OnDestroy(() => {
        this.items = [];
        AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', '[]');
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
        this.appContext.menu(null);
      });
      Function('openMenu', () => {
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', true);
        this.appContext.menu(this.items.map((item: MenuItem) => item.name));
        return null;
      });
      Function('closeMenu', () => {
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
        this.appContext.menu(null);
        return null;
      });
      Function('hideMenu', () => {
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
        this.appContext.menu(null);
        return null;
      });
      AsyncFunction('addDevMenuCallbacks', async (args: Object[]): Promise<null> => {
        this.items = checkedItems(args[0] as MenuItem[]);
        AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', JSON.stringify(this.items));
        return null;
      });
      AsyncFunction('getPreferencesAsync', async (): Promise<Record<string, Object>> => {
        const latest = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-dev-menu' });
        const raw = latest.getAllSync() as Record<string, Object>;
        const result: Record<string, Object> = {};
        result['motionGestureEnabled'] = true;
        result['touchGestureEnabled'] = true;
        result['keyCommandsEnabled'] = true;
        result['showsAtLaunch'] = false;
        result['isOnboardingFinished'] = false;
        result['showFloatingActionButton'] = true;
        const keys = Object.keys(raw);
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i];
          result[key] = raw[key];
        }
        return result;
      });
      AsyncFunction('setPreferencesAsync', async (args: Object[]): Promise<null> => {
        const opts = args[0] as Record<string, boolean> | null | undefined;
        if (!opts || typeof opts !== 'object') {
          return null;
        }
        const latest = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-dev-menu' });
        for (const key of Object.keys(opts)) {
          const value = opts[key] === true;
          latest.putSync(key, value);
          if (key === 'showFloatingActionButton') {
            AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', value);
          }
        }
        await latest.flush();
        return null;
      });
    });
  }
}
