import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class GlassEffectModule extends ExpoModule {
  public name: string = 'ExpoGlassEffect';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['GlassView'] = new ExpoViewConfig(['glassEffectStyle', 'tintColor', 'colorScheme', 'isInteractive'], []);
    this.constants['isGlassEffectAPIAvailable'] = false;
    this.constants['isLiquidGlassAvailable'] = false;
  }
}
