import { systemDateTime } from '@kit.BasicServicesKit';
import {
  Constant,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class InsightsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoInsights');
      const started = systemDateTime.getUptime(systemDateTime.TimeType.STARTUP);
      Constant('launchTimestamp', (): number => Date.now());
      Function(
        'getElapsedLaunchTime',
        (): number => systemDateTime.getUptime(systemDateTime.TimeType.STARTUP) - started
      );
    });
  }
}
