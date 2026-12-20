import { ExpoModule, ExpoModuleContext, ExpoViewConfig, ExpoError } from '@expo-rnoh/expo-modules-core';

export class DomWebViewModule extends ExpoModule {
  public name: string = 'ExpoDomWebViewModule';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.views['default'] = new ExpoViewConfig(
      [
        'source',
        'injectedJavaScript',
        'injectedJavaScriptBeforeContentLoaded',
        'injectedJavaScriptObject',
        'mediaPlaybackRequiresUserAction',
        'allowFileAccess',
        'allowFileAccessFromFileURLs',
        'scrollEnabled',
        'showsHorizontalScrollIndicator',
        'showsVerticalScrollIndicator',
        'webviewDebuggingEnabled',
        'useExpoModulesBridge',
        'nestedScrollEnabled',
      ],
      ['onMessage', 'onRenderProcessGone'],
      ['injectJavaScript', 'reload', 'scrollTo']
    );
    this.methods.set('evalJsForWebViewAsync', async (args: Object[]) => {
      const webViewId = args.length > 0 ? String(args[0]) : '';
      const script = args.length > 1 && typeof args[1] === 'string' ? args[1] : '';
      const handler = context.resources.views.get('web:' + webViewId);
      if (!handler) {
        throw new ExpoError('ERR_WEB_VIEW', 'Missing WebView');
      }
      if (script.length === 0) {
        return null;
      }
      return handler(['injectJavaScript', script]);
    });
  }
}
