import { preferences } from '@kit.ArkData';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

import { MenuItem, checkedItems } from '@expo-rnoh/expo-dev-menu-interface';

export class DevMenuModule extends ExpoModule {
  public name: string = 'ExpoDevMenu';
  private items: MenuItem[] = [];
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = preferences.getPreferencesSync(context.ability, { name: 'expo-dev-menu' });
    const showFab = store.getSync('showFloatingActionButton', true) as boolean;
    const showsAtLaunch = store.getSync('showsAtLaunch', false) as boolean;
    AppStorage.setOrCreate<boolean>('ExpoDevMenuAvailable', true);
    AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', showFab);
    if (!AppStorage.has('ExpoDevMenuCustomItemsJson')) {
      AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', '[]');
    }
    AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', showsAtLaunch);
    this.syncMethods.set('openMenu', () => {
      AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', true);
      context.menu(this.items.map((item: MenuItem) => item.name));
      return null;
    });
    this.syncMethods.set('closeMenu', () => {
      AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
      context.menu(null);
      return null;
    });
    this.syncMethods.set('hideMenu', () => {
      AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
      context.menu(null);
      return null;
    });
    this.methods.set('addDevMenuCallbacks', async (args: Object[]): Promise<null> => {
      this.items = checkedItems(args[0] as MenuItem[]);
      AppStorage.setOrCreate<string>('ExpoDevMenuCustomItemsJson', JSON.stringify(this.items));
      return null;
    });
    this.methods.set('getPreferencesAsync', async () => {
      const latest = preferences.getPreferencesSync(context.ability, { name: 'expo-dev-menu' });
      return latest.getAllSync();
    });
    this.methods.set('setPreferencesAsync', async (args: Object[]): Promise<null> => {
      const opts = args[0] as Record<string, boolean>;
      const latest = preferences.getPreferencesSync(context.ability, { name: 'expo-dev-menu' });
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
  }
}
