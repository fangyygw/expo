import {
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class LogBoxModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoLogBox');
      Function('isEnabled', (): boolean => {
        return this.appContext.ability.applicationInfo.debug;
      });
      Function('show', (args: Object[]): null => {
        if (!this.appContext.ability.applicationInfo.debug) {
          throw new ExpoError('ERR_LOGBOX_DISABLED', 'Debug builds only');
        }
        const message = args[0] as string;
        if (!message?.trim()) {
          throw new ExpoError('ERR_LOGBOX_MESSAGE', 'Missing error message');
        }
        this.appContext.emit('expo:ExpoLogBox:message', message);
        return null;
      });
    });
  }
}
