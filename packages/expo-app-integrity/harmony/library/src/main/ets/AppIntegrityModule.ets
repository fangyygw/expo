import { safetyDetect } from '@kit.DeviceSecurityKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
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
        return canIUse('SystemCapability.Security.SafetyDetect');
      });
      AsyncFunction('checkSystemIntegrityAsync', async (args: Object[]): Promise<string> => {
        if (!canIUse('SystemCapability.Security.SafetyDetect')) {
          throw new ExpoError(
            'ERR_UNSUPPORTED',
            'SystemCapability.Security.SafetyDetect is not supported on this device'
          );
        }
        const req: safetyDetect.SysIntegrityRequest = { nonce: args[0] as string };
        const signed = await safetyDetect.checkSysIntegrity(req);
        return signed.result;
      });
    });
  }
}
