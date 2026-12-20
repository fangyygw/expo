import { ExpoModule, ExpoModuleContext, ExpoViewConfig } from '@expo-rnoh/expo-modules-core';

export class MeshGradientModule extends ExpoModule {
  public name: string = 'ExpoMeshGradient';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      ['columns', 'rows', 'colors', 'points', 'smoothsColors', 'resolution', 'ignoresSafeArea', 'mask'],
      []
    );
  }
}
