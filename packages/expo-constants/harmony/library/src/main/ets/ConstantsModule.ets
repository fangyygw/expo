import { webview } from '@kit.ArkWeb';
import { util } from '@kit.ArkTS';
import { deviceInfo } from '@kit.BasicServicesKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class ConstantsModule extends ExpoModule {
  public name: string = 'ExponentConstants';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['executionEnvironment'] = 'bare';
    this.constants['sessionId'] = util.generateRandomUUID(true);
    this.constants['deviceName'] = deviceInfo.marketName;
    this.constants['systemVersion'] = deviceInfo.osFullName;
    this.methods.set('getWebViewUserAgentAsync', async (): Promise<string> => {
      return webview.WebviewController.getDefaultUserAgent();
    });
    const resources = context.ability.resourceManager;
    try {
      const bytes = resources.getRawFileContentSync('app.config');
      const config = util.TextDecoder.create('utf-8').decodeToString(bytes);
      this.constants['manifest'] = JSON.parse(config) as Object;
    } catch (error) {
      console.warn('Expo could not load the embedded public app.config: ' + (error as Error).message);
    }
  }
}
