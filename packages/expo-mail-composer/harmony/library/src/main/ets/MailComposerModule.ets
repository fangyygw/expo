import { bundleManager } from '@kit.AbilityKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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
  return bundleManager.canOpenLink('mailto://compose');
}

export class MailComposerModule extends ExpoModule {
  public name: string = 'ExpoMailComposer';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => available());
    this.syncMethods.set('getClients', () => {
      const clients: MailClient[] = [];
      if (available()) clients.push(new MailClient());
      return clients;
    });
    this.methods.set('composeAsync', async (args: Object[]): Promise<Draft> => {
      const input = args[0] as MailOptions;
      if (input.attachments?.length || input.isHtml) {
        throw new ExpoError('ERR_MAIL_FORMAT', 'The mailto composer only supports plain text without attachments');
      }
      const addresses = (input.recipients ?? []).map((email: string) => encodeURIComponent(email)).join(',');
      const query: string[] = [];
      if (input.body) query.push('body=' + encodeURIComponent(input.body));
      if (input.subject) query.push('subject=' + encodeURIComponent(input.subject));
      if (input.ccRecipients?.length) query.push('cc=' + encodeURIComponent(input.ccRecipients.join(',')));
      if (input.bccRecipients?.length) query.push('bcc=' + encodeURIComponent(input.bccRecipients.join(',')));
      const uri = 'mailto:' + addresses + '?' + query.join('&');
      await context.ability.startAbility({ action: 'ohos.want.action.viewData', uri: uri });
      return new Draft();
    });
  }
}
