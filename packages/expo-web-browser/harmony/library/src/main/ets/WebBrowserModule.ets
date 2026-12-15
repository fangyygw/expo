import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class BrowserResult {
  public type: string = 'opened';
}

export class WebBrowserModule extends ExpoModule {
  public name: string = 'ExpoWebBrowser';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('openBrowserAsync', async (args: Object[]): Promise<BrowserResult> => {
      const url = args[0] as string;
      if (!/^https?:\/\//i.test(url)) {
        throw new ExpoError('ERR_INVALID_URL', 'Web browser requires an HTTP or HTTPS URL');
      }
      await context.ability.openLink(url);
      return new BrowserResult();
    });
  }
}
