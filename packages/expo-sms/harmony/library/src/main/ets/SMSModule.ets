import { sms } from '@kit.TelephonyKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface SMSOptions {
  attachments?: Object[];
}
class SMSResult {
  public result: string = 'unknown';
}

export class SMSModule extends ExpoModule {
  public name: string = 'ExpoSMS';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => {
      return canIUse('SystemCapability.Telephony.SmsMms') && sms.hasSmsCapability();
    });
    this.methods.set('sendSMSAsync', async (args: Object[]): Promise<SMSResult> => {
      const options = args[2] as SMSOptions;
      if (options?.attachments?.length) {
        throw new ExpoError('ERR_SMS_ATTACHMENT', 'MMS attachments are not supported');
      }
      const recipients = (args[0] as string[]).map((number: string) => encodeURIComponent(number)).join(',');
      const uri = 'sms:' + recipients + '?body=' + encodeURIComponent(args[1] as string);
      await context.ability.startAbility({ action: 'ohos.want.action.viewData', uri: uri });
      return new SMSResult();
    });
  }
}
