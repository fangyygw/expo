import { ExpoModule, ExpoModuleContext, ExpoViewConfig, ExpoError } from '@expo-rnoh/expo-modules-core';

export class DomWebViewModule extends ExpoModule {
  public name: string = 'ExpoDomWebViewModule';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(['source','injectedJavaScript','injectedJavaScriptBeforeContentLoaded',
      'injectedJavaScriptObject','mediaPlaybackRequiresUserAction','allowFileAccess','scrollEnabled'],
      ['onMessage','onRenderProcessGone'],['injectJavaScript','reload','scrollTo']);
    this.methods.set('evalJsForWebViewAsync', async (args: Object[]) => {
      const handler = context.resources.views.get('web:' + String(args[0]));
      if (!handler) throw new ExpoError('ERR_WEB_VIEW','Missing WebView');
      return handler(['injectJavaScript', args[1]]);
    });
  }
}
