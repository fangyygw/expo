import { sms } from '@kit.TelephonyKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface SMSOptions {
  attachments?: Object[];
}
class SMSResult {
  public result: string = 'unknown';
}

export class SMSModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSMS');
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => {
        return canIUse('SystemCapability.Telephony.SmsMms') && sms.hasSmsCapability();
      });
      AsyncFunction('sendSMSAsync', async (args: Object[]): Promise<SMSResult> => {
        const options = args[2] as SMSOptions;
        if (options?.attachments?.length) {
          throw new ExpoError('ERR_SMS_ATTACHMENT', 'MMS attachments are not supported');
        }
        const recipients = (args[0] as string[]).map((number: string) => encodeURIComponent(number)).join(',');
        const uri = 'sms:' + recipients + '?body=' + encodeURIComponent(args[1] as string);
        await this.appContext.ability.startAbility({ action: 'ohos.want.action.viewData', uri: uri });
        return new SMSResult();
      });
    });
  }
}
