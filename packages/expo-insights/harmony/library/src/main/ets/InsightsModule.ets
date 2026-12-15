import { systemDateTime } from '@kit.BasicServicesKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class InsightsModule extends ExpoModule {
  public name: string = 'ExpoInsights';
  constructor(context: ExpoModuleContext) {
    super(context);
    const started = systemDateTime.getUptime(systemDateTime.TimeType.STARTUP);
    this.constants['launchTimestamp'] = Date.now();
    this.syncMethods.set('getElapsedLaunchTime', () => systemDateTime.getUptime(systemDateTime.TimeType.STARTUP) - started);
  }
}
