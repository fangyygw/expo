import { ExpoModule, ExpoModuleContext, ExpoError } from '@expo-rnoh/expo-modules-core';

export class LogBoxModule extends ExpoModule {
  public name: string = 'ExpoLogBox';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('isEnabled', () => context.ability.applicationInfo.debug);
    this.syncMethods.set('show', (args: Object[]) => {
      if (!context.ability.applicationInfo.debug) throw new ExpoError('ERR_LOGBOX_DISABLED', 'Debug builds only');
      const message = args[0] as string;
      if (!message?.trim()) throw new ExpoError('ERR_LOGBOX_MESSAGE', 'Missing error message');
      context.emit('expo:ExpoLogBox:message', message);
      return null;
    });
  }
}
