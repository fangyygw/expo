import { preferences } from '@kit.ArkData';
import {
  AsyncFunction,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
} from '@expo-rnoh/expo-modules-core';

import { MenuItem, checkedItems } from '@expo-rnoh/expo-dev-menu-interface';

export class DevMenuModule extends Module {
  private items: MenuItem[] = [];

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevMenu');
      OnCreate(() => {
        const store = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-dev-menu' });
        const showFab = store.getSync('showFloatingActionButton', true) as boolean;
        const showsAtLaunch = store.getSync('showsAtLaunch', false) as boolean;
        AppStorage.setOrCreate<boolean>('ExpoDevMenuAvailable', true);
        AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', showFab);
        if (!AppStorage.has('ExpoDevMenuCustomItemsJson')) {
          AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', '[]');
        }
        AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', showsAtLaunch);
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
      AsyncFunction('getPreferencesAsync', async () => {
        const latest = preferences.getPreferencesSync(this.appContext.ability, { name: 'expo-dev-menu' });
        return latest.getAllSync();
      });
      AsyncFunction('setPreferencesAsync', async (args: Object[]): Promise<null> => {
        const opts = args[0] as Record<string, boolean>;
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
