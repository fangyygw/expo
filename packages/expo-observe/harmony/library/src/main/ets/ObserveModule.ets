import { ExpoModule, ExpoModuleContext, ExpoError } from '@expo-rnoh/expo-modules-core';

export class ObserveModule extends ExpoModule {
  public name: string = 'ExpoObserve';
  private defaults: Record<string,Object> = {};
  private integrations: Record<string,Object> = {};
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('setBundleDefaults',(args: Object[]) => {
      this.defaults = args[0] as Record<string,Object>;
      return null;
    });
    this.syncMethods.set('configure',(args: Object[]) => {
      const options = args[0] as Record<string,Object>;
      if (options['integrations']) this.integrations = options['integrations'] as Record<string,Object>;
      this.sendEvent('configure',options);
      return null;
    });
    this.syncMethods.set('getIntegrations',() => this.integrations);
    this.methods.set('dispatchEvents',async (): Promise<null> => {
      throw new ExpoError('ERR_OBSERVE_TRANSPORT','No telemetry transport configured for HarmonyOS');
    });
  }
}
