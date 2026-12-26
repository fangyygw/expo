import {
  Constant,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class GlassEffectModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoGlassEffect');
      View('GlassView', () => {
        Props('glassEffectStyle', 'tintColor', 'colorScheme', 'isInteractive');
      });
      View('GlassContainer', () => {
        Props('spacing');
      });
      Constant('isGlassEffectAPIAvailable', (): boolean => false);
      Constant('isLiquidGlassAvailable', (): boolean => false);
    });
  }
}
