import { resourceManager } from '@kit.LocalizationKit';
import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

const SYMBOL_NAME_PATTERN: RegExp = new RegExp('^[a-zA-Z0-9_]+$');

export class SymbolModule extends ExpoModule {
  public name: string = 'SymbolModule';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      ['name', 'size', 'weight', 'tintColor', 'type', 'colors'],
      []
    );
    this.syncMethods.set('isSymbolAvailable', (args: Object[]) => {
      if (args.length === 0 || typeof args[0] !== 'string') {
        return false;
      }
      const name = args[0] as string;
      if (!SYMBOL_NAME_PATTERN.test(name)) {
        return false;
      }
      try {
        return resourceManager.getSystemResourceManager().getSymbolByName(name) > 0;
      } catch (_error) {
        return false;
      }
    });
  }
}
