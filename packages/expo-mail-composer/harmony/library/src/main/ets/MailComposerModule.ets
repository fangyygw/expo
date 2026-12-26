import { bundleManager } from '@kit.AbilityKit';
import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface MailOptions {
  recipients?: string[];
  ccRecipients?: string[];
  bccRecipients?: string[];
  body?: string;
  subject?: string;
  attachments?: string[];
  isHtml?: boolean;
}

class Draft {
  public status: string = 'undetermined';
}

class MailClient {
  public label: string = 'Mail';
  public url: string = 'mailto:';
}

function available(): boolean {
  try {
    return bundleManager.canOpenLink('mailto://compose');
  } catch {
    return false;
  }
}

export class MailComposerModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoMailComposer');
      AsyncFunction('isAvailableAsync', async (): Promise<boolean> => available());
      Function('getClients', () => {
        const clients: MailClient[] = [];
        if (available()) clients.push(new MailClient());
        return clients;
      });
      AsyncFunction('composeAsync', async (args: Object[]): Promise<Draft> => {
        const emptyOptions: MailOptions = {};
        const input = (args[0] as MailOptions | undefined) ?? emptyOptions;
        if (input.attachments?.length || input.isHtml) {
          throw new ExpoError('ERR_MAIL_FORMAT', 'The mailto composer only supports plain text without attachments');
        }
        const addresses = (input.recipients ?? []).map((email: string) => encodeURIComponent(email)).join(',');
        const query: string[] = [];
        if (input.body) query.push('body=' + encodeURIComponent(input.body));
        if (input.subject) query.push('subject=' + encodeURIComponent(input.subject));
        if (input.ccRecipients?.length) query.push('cc=' + encodeURIComponent(input.ccRecipients.join(',')));
        if (input.bccRecipients?.length) query.push('bcc=' + encodeURIComponent(input.bccRecipients.join(',')));
        const suffix = query.length > 0 ? '?' + query.join('&') : '';
        const uri = 'mailto:' + addresses + suffix;
        await this.appContext.ability.startAbility({ action: 'ohos.want.action.viewData', uri: uri });
        return new Draft();
      });
    });
  }
}
