import {
  AsyncFunction,
  Events,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class ObserveModule extends Module {
  private defaults: Record<string, Object> = {};
  private integrations: Record<string, Object> = {};

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoObserve');
      Events('configure');
      Function('setBundleDefaults', (args: Object[]) => {
        const input = (args[0] as Record<string, Object> | undefined) ?? {};
        const env = input['environment'];
        if (typeof env === 'string' && env.length > 0) {
          this.defaults = input;
        }
        return null;
      });
      Function('configure', (args: Object[]) => {
        const options = (args[0] as Record<string, Object> | undefined) ?? {};
        const nextIntegrations = options['integrations'] as Record<string, Object> | undefined;
        this.integrations = nextIntegrations ?? {};
        const payload: Record<string, Object> = { 'integrations': this.integrations };
        this.sendEvent('configure', payload);
        return null;
      });
      Function('getIntegrations', () => this.integrations);
      AsyncFunction('dispatchEvents', async (): Promise<null> => {
        throw new ExpoError('ERR_OBSERVE_TRANSPORT', 'No telemetry transport configured for HarmonyOS');
      });
    });
  }
}
