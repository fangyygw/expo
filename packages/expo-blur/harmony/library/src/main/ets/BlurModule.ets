import {
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class BlurModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBlur');
      View('ExpoBlurView', () => {
        Props(['tint', 'intensity', 'blurMethod', 'blurReductionFactor', 'blurTargetId']);
        Events([]);
      });
    });
  }
}
