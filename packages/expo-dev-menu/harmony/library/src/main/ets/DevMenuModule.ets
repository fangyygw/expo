import { preferences } from '@kit.ArkData';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

import { MenuItem, checkedItems } from '@expo-rnoh/expo-dev-menu-interface';

export class DevMenuModule extends ExpoModule {
  public name: string = 'ExpoDevMenu';
  private items: MenuItem[] = [];
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = preferences.getPreferencesSync(context.ability, {name:'expo-dev-menu'});
    this.syncMethods.set('openMenu', () => {
      context.menu(this.items.map((item: MenuItem) => item.name));
      return null;
    });
    this.syncMethods.set('closeMenu', () => {
      context.menu(null);
      return null;
    });
    this.syncMethods.set('hideMenu', () => {
      context.menu(null);
      return null;
    });
    this.methods.set('addDevMenuCallbacks', async (args: Object[]): Promise<null> => {
      this.items = checkedItems(args[0] as MenuItem[]);
      return null;
    });
    this.methods.set('getPreferencesAsync', async () => store.getAllSync());
    this.methods.set('setPreferencesAsync', async (args: Object[]): Promise<null> => {
      const opts = args[0] as Record<string, boolean>;
      for (const key of Object.keys(opts)) store.putSync(key,opts[key]);
      await store.flush();
      return null;
    });
  }
}
