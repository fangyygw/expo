import {
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class LinearGradientModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLinearGradient');
      View('default', () => {
        Props('colors', 'locations', 'startPoint', 'endPoint', 'borderRadii', 'angle', 'stops');
      });
    });
  }
}
