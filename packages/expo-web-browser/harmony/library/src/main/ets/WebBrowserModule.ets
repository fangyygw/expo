import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name
} from '@expo-rnoh/expo-modules-core';

const HTTP_URL_REGEX: RegExp = new RegExp('^https?://', 'i');

class BrowserResult {
  public type: string = 'opened';
}

export class WebBrowserModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoWebBrowser');
      AsyncFunction('openBrowserAsync', async (args: Object[]): Promise<BrowserResult> => {
        const url = args[0] as string;
        if (!HTTP_URL_REGEX.test(url)) {
          throw new ExpoError('ERR_INVALID_URL', 'Web browser requires an HTTP or HTTPS URL');
        }
        await context.ability.openLink(url);
        return new BrowserResult();
      });
    });
  }
}
