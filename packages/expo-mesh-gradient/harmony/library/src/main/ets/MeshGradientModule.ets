import {
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class MeshGradientModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoMeshGradient');
      View('default', () => {
        Props(['columns', 'rows', 'colors', 'points', 'smoothsColors', 'resolution', 'ignoresSafeArea', 'mask']);
      });
    });
  }
}
