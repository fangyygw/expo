import { resourceManager } from '@kit.LocalizationKit';
import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class SymbolModule extends ExpoModule {
  public name: string = 'SymbolModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(['name','size','weight','tintColor'], []);
    this.syncMethods.set('isSymbolAvailable', (args: Object[]) => {
      const name = args[0] as string;
      if (!/^[a-zA-Z0-9_]+$/.test(name)) return false;
      try {
        return resourceManager.getSystemResourceManager().getSymbolByName(name) > 0;
      } catch (error) {
        return false;
      }
    });
  }
}
