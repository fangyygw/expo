import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class BrownfieldModule extends ExpoModule {
  public name: string = 'ExpoBrownfieldModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('popToNative', () => {
      context.ability.terminateSelf().catch((error: Error) => console.warn(error.message));
      return null;
    });
    this.syncMethods.set('setNativeBackEnabled', (args: Object[]) => {
      context.ability.eventHub.emit('expoBrownfieldBack', args[0]);
      return null;
    });
    this.syncMethods.set('sendMessage', (args: Object[]) => {
      context.ability.eventHub.emit('expoBrownfieldMessage',args[0]);
      return null;
    });
    context.ability.eventHub.on('expoBrownfieldResponse',this.receive);
  }
  private receive = (value: Object): void => this.sendEvent('onMessage',value);
  public override destroy(): void {
    this.context.ability.eventHub.off('expoBrownfieldResponse',this.receive);
  }
}
