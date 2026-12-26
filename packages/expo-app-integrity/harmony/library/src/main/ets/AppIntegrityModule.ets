import { safetyDetect } from '@kit.DeviceSecurityKit';
import {
  AsyncFunction,
  Constant,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

export class AppIntegrityModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoAppIntegrity');
      Constant('isSupported', (): boolean => {
        return canIUse('SystemCapability.Security.DeviceSecurity');
      });
      AsyncFunction('checkSystemIntegrityAsync', async (args: Object[]): Promise<string> => {
        const signed = await safetyDetect.checkSysIntegrity({ nonce: args[0] as string });
        return signed.result;
      });
    });
  }
}
