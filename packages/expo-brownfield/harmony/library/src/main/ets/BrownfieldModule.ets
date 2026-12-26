import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

export class BrownfieldModule extends Module {
  private receive = (value: Object): void => this.sendEvent('onMessage', value);

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBrownfieldModule');
      Events('onMessage');
      OnCreate(() => {
        this.appContext.ability.eventHub.on('expoBrownfieldResponse', this.receive);
      });
      OnDestroy(() => {
        this.appContext.ability.eventHub.off('expoBrownfieldResponse', this.receive);
      });
      Function('popToNative', () => {
        this.appContext.ability.terminateSelf().catch((error: Error) => console.warn(error.message));
        return null;
      });
      Function('setNativeBackEnabled', (args: Object[]) => {
        this.appContext.ability.eventHub.emit('expoBrownfieldBack', args[0]);
        return null;
      });
      Function('sendMessage', (args: Object[]) => {
        this.appContext.ability.eventHub.emit('expoBrownfieldMessage', args[0]);
        return null;
      });
    });
  }
}
