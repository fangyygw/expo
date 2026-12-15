import { webview } from '@kit.ArkWeb';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { resourcesByAbility } from '@expo-rnoh/expo-modules-core';

interface Source { uri: string; }
interface Props {
  source: Source;
  injectedJavaScript?: string;
  injectedJavaScriptBeforeContentLoaded?: string;
  injectedJavaScriptObject?: string;
  mediaPlaybackRequiresUserAction?: boolean;
  allowFileAccess?: boolean;
}
class Message {
  public type: string = 'onMessage';
  public data: Record<string,Object>;
  constructor(value: string, url: string, tag: number) {
    this.data = {'data':value,'url':url,'target':tag,'webViewId':tag};
  }
}
class ProxyObject {
  public postMessage: (value: string) => void;
  constructor(send: (value: string) => void) {
    this.postMessage = send;
  }
}

@Component
export struct DomSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private url: string = '';
  private web: webview.WebviewController = new webview.WebviewController();
  private tag: number = 0;
  private bridge: ProxyObject = new ProxyObject((value: string) => {
    this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, new Message(value,this.url,this.tag));
  });
  private update(): void {
    const props = JSON.parse(this.payload) as Props;
    this.url = props.source?.uri ?? '';
  }
  aboutToAppear(): void {
    this.update();
    resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(this.viewId,(args: Object[]) => this.command(args));
  }
  aboutToDisappear(): void {
    const resources = resourcesByAbility.get(this.ctx.uiAbilityContext);
    resources?.views.delete(this.viewId);
    resources?.views.delete('web:' + this.tag);
  }
  private async command(args: Object[]): Promise<null> {
    if (args[0] === 'reload') this.web.refresh();
    if (args[0] === 'injectJavaScript') await this.web.runJavaScript(args[1] as string);
    if (args[0] === 'scrollTo') {
      const point = args[1] as Record<string,number>;
      this.web.scrollTo(point['x'] ?? 0,point['y'] ?? 0);
    }
    return null;
  }

  build() {
    Web({src:this.url, controller:this.web})
      .width('100%')
      .height('100%')
      .javaScriptAccess(true)
      .fileAccess((JSON.parse(this.payload) as Props).allowFileAccess ?? false)
      .mediaPlayGestureAccess((JSON.parse(this.payload) as Props).mediaPlaybackRequiresUserAction ?? true)
      .javaScriptProxy({object:this.bridge,name:'ReactNativeWebView',methodList:['postMessage'],controller:this.web})
      .onControllerAttached(() => {
        this.tag = this.web.getWebId();
        resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set('web:' + this.tag,(args: Object[]) => this.command(args));
      })
      .onPageBegin(() => {
        const options = JSON.parse(this.payload) as Props;
        const payload = JSON.stringify(options.injectedJavaScriptObject ?? '{}');
        this.web.runJavaScript('window.ReactNativeWebView.injectedObjectJson = () => ' + payload + ';' +
          (options.injectedJavaScriptBeforeContentLoaded ?? '')).catch((e: Error) => console.warn(e.message));
      })
      .onPageEnd(() => {
        const script = (JSON.parse(this.payload) as Props).injectedJavaScript;
        if (script) this.web.runJavaScript(script).catch((e: Error) => console.warn(e.message));
      })
  }
}
