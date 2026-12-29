import { Want } from '@kit.AbilityKit';
import { sms } from '@kit.TelephonyKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

const MMS_BUNDLE_NAME = 'com.ohos.mms';
const MMS_ABILITY_NAME = 'com.ohos.mms.MainAbility';
const WHITESPACE_REGEX: RegExp = new RegExp('\\s+', 'g');

interface SMSOptions {
  attachments?: Object[];
}

class SMSResult {
  public result: string = 'unknown';
}

class ContactObject {
  public contactsName: string = '';
  public telephone: string;

  constructor(telephone: string) {
    this.telephone = telephone;
  }
}

function hasSmsSupport(): boolean {
  try {
    return canIUse('SystemCapability.Telephony.SmsMms') && sms.hasSmsCapability();
  } catch (_err) {
    return false;
  }
}

function normalizeRecipients(raw: Object | undefined): string[] {
  const recipients: string[] = [];
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      recipients.push(trimmed);
    }
    return recipients;
  }
  if (Array.isArray(raw)) {
    const list = raw as Object[];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (typeof item === 'string') {
        const trimmed = (item as string).trim();
        if (trimmed.length > 0) {
          recipients.push(trimmed);
        }
      }
    }
  }
  return recipients;
}

function buildMmsWant(recipients: string[], message: string): Want {
  if (recipients.length > 0) {
    const contacts: ContactObject[] = [];
    for (let i = 0; i < recipients.length; i++) {
      contacts.push(new ContactObject(recipients[i]));
    }
    const params: Record<string, Object> = {
      'pageFlag': 'conversation',
      'contactObjects': JSON.stringify(contacts),
      'content': message,
    };
    const want: Want = {
      bundleName: MMS_BUNDLE_NAME,
      abilityName: MMS_ABILITY_NAME,
      parameters: params,
    };
    return want;
  }
  const params: Record<string, Object> = {
    'pageFlag': 'conversation',
    'content': message,
  };
  const want: Want = {
    bundleName: MMS_BUNDLE_NAME,
    abilityName: MMS_ABILITY_NAME,
    parameters: params,
  };
  return want;
}

function buildFallbackSmsUri(recipients: string[], message: string): string {
  const cleaned: string[] = [];
  for (let i = 0; i < recipients.length; i++) {
    // Keep "+" intact because HarmonyOS Messages does not URL-decode the sms: path segment.
    const item = recipients[i].replace(WHITESPACE_REGEX, '');
    if (item.length > 0) {
      cleaned.push(item);
    }
  }
  const base = 'sms:' + cleaned.join(',');
  return message.length > 0 ? base + '?body=' + encodeURIComponent(message) : base;
}

export class SMSModule extends Module {
  private pendingResolve: ((result: SMSResult) => void) | undefined = undefined;
  private composerLeftApp: boolean = false;

  private resolvePending(): void {
    const resolve = this.pendingResolve;
    this.pendingResolve = undefined;
    this.composerLeftApp = false;
    if (resolve !== undefined) {
      resolve(new SMSResult());
    }
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSMS');
      OnAppEntersBackground(() => {
        if (this.pendingResolve !== undefined) {
          this.composerLeftApp = true;
        }
      });
      OnAppEntersForeground(() => {
        if (this.pendingResolve !== undefined && this.composerLeftApp) {
          this.resolvePending();
        }
      });
      OnDestroy(() => {
        this.resolvePending();
      });
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => {
        return hasSmsSupport();
      });
      AsyncFunction('sendSMSAsync', (args: Object[]): Promise<SMSResult> => {
        return this.sendSMS(args);
      });
    });
  }

  private async sendSMS(args: Object[]): Promise<SMSResult> {
    const options = args.length > 2 ? (args[2] as SMSOptions | undefined) : undefined;
    if (options?.attachments && options.attachments.length > 0) {
      throw new ExpoError('ERR_SMS_ATTACHMENT', 'MMS attachments are not supported');
    }
    if (!hasSmsSupport()) {
      throw new ExpoError('ERR_SMS_UNAVAILABLE', 'SMS service is not available on this device');
    }
    if (this.pendingResolve !== undefined) {
      throw new ExpoError(
        'ERR_SMS_IN_PROGRESS',
        'SMS sending in progress. Await the old request and then try again.'
      );
    }

    const recipients = normalizeRecipients(args.length > 0 ? args[0] : undefined);
    const message = args.length > 1 && typeof args[1] === 'string' ? (args[1] as string) : '';

    const completion = new Promise<SMSResult>((resolve) => {
      this.pendingResolve = resolve;
      this.composerLeftApp = false;
    });

    try {
      await this.appContext.ability.startAbility(buildMmsWant(recipients, message));
    } catch (_explicitErr) {
      try {
        const fallbackWant: Want = {
          action: 'ohos.want.action.viewData',
          uri: buildFallbackSmsUri(recipients, message),
        };
        await this.appContext.ability.startAbility(fallbackWant);
      } catch (fallbackErr) {
        this.pendingResolve = undefined;
        this.composerLeftApp = false;
        const msg = (fallbackErr as Error).message;
        throw new ExpoError('ERR_SMS_SEND_FAILED', 'Unable to open SMS application: ' + msg);
      }
    }

    return await completion;
  }
}
