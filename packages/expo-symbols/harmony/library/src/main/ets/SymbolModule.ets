import { resourceManager } from '@kit.LocalizationKit';
import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View
} from '@expo-rnoh/expo-modules-core';

const SYMBOL_NAME_PATTERN: RegExp = new RegExp('^[a-zA-Z0-9_]+$');

export class SymbolModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('SymbolModule');
      View('default', () => {
        Props('name', 'size', 'weight', 'tintColor', 'type', 'colors');
        Events([]);
      });
      Function('isSymbolAvailable', (args: Object[]): boolean => {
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
    });
  }
}
