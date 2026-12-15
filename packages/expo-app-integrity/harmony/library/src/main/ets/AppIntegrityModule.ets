import { safetyDetect } from '@kit.DeviceSecurityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class AppIntegrityModule extends ExpoModule {
  public name: string = 'ExpoAppIntegrity';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['isSupported'] = canIUse('SystemCapability.Security.DeviceSecurity');
    this.methods.set('checkSystemIntegrityAsync', async (args: Object[]) => {
      const signed = await safetyDetect.checkSysIntegrity({nonce: args[0] as string});
      return signed.result;
    });
  }
}
