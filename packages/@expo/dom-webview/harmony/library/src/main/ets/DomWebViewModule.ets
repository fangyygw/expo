import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View,
} from '@expo-rnoh/expo-modules-core';

export class DomWebViewModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDomWebViewModule');
      View('default', () => {
        Props([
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
        ]);
        Events(['onMessage', 'onRenderProcessGone']);
        AsyncFunction('injectJavaScript');
        AsyncFunction('reload');
        AsyncFunction('scrollTo');
      });
      AsyncFunction('evalJsForWebViewAsync', async (args: Object[]): Promise<Object | null | undefined> => {
        const webViewId = args.length > 0 ? String(args[0]) : '';
        const script = args.length > 1 && typeof args[1] === 'string' ? args[1] : '';
        const handler = this.appContext.resources.views.get('web:' + webViewId);
        if (!handler) {
          throw new ExpoError('ERR_WEB_VIEW', 'Missing WebView');
        }
        if (script.length === 0) {
          return null;
        }
        return handler(['injectJavaScript', script]);
      });
    });
  }
}
