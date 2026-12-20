import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class BlurModule extends ExpoModule {
  public name: string = 'ExpoBlur';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['ExpoBlurView'] = new ExpoViewConfig(
      ['tint', 'intensity', 'blurMethod', 'blurReductionFactor', 'blurTargetId'],
      []
    );
  }
}
