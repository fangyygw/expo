import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class LinearGradientModule extends ExpoModule {
  public name: string = 'ExpoLinearGradient';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      ['colors', 'locations', 'startPoint', 'endPoint', 'borderRadii', 'angle', 'stops'],
      []
    );
  }
}
