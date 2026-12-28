import { webview } from '@kit.ArkWeb';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent, resourcesByAbility } from '@expo-rnoh/expo-modules-core';

interface Source {
  uri?: string;
}

interface Props {
  source?: Source;
  injectedJavaScript?: string;
  injectedJavaScriptBeforeContentLoaded?: string;
  injectedJavaScriptObject?: string;
  mediaPlaybackRequiresUserAction?: boolean;
  allowFileAccess?: boolean;
  showsHorizontalScrollIndicator?: boolean;
  showsVerticalScrollIndicator?: boolean;
  webviewDebuggingEnabled?: boolean;
}

class MessageEventPayload {
  public type: string = 'onMessage';
  public data: Record<string, Object>;

  constructor(value: string, url: string, title: string, tag: number) {
    this.data = {
      'data': value,
      'url': url,
      'title': title,
      'target': tag,
      'webViewId': tag,
    };
  }
}

class RenderProcessGonePayload {
  public type: string = 'onRenderProcessGone';
  public data: Record<string, Object>;

  constructor(url: string, title: string, didCrash: boolean) {
    this.data = {
      'url': url,
      'title': title,
      'didCrash': didCrash,
    };
  }
}

class ProxyObject {
  public postMessage: (value: string) => void;
  public injectedObjectJson: () => string;

  constructor(send: (value: string) => void, readInjectedObject: () => string) {
    this.postMessage = send;
    this.injectedObjectJson = readInjectedObject;
  }
}

@Component
export struct DomSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('update') revision: number = 0;
  @State private url: string = '';
  @State private allowFileAccess: boolean = true;
  @State private mediaPlaybackRequiresUserAction: boolean = true;
  @State private showsHorizontalScrollIndicator: boolean = true;
  @State private showsVerticalScrollIndicator: boolean = true;
  private injectedJavaScript: string = '';
  private injectedJavaScriptBeforeContentLoaded: string = '';
  private injectedJavaScriptObject: string = '{}';
  private isControllerAttached: boolean = false;
  private web: webview.WebviewController = new webview.WebviewController();
  private webTag: number = 0;
  private bridge: ProxyObject = new ProxyObject(
    (value: string) => {
      const currentUrl = this.readCurrentUrl();
      const currentTitle = this.readCurrentTitle();
      const event = new MessageEventPayload(value, currentUrl, currentTitle, this.webTag);
      emitExpoViewEvent(this.ctx, this.tag, this.viewId, event.type, event.data);
    },
    (): string => this.injectedJavaScriptObject
  );

  private readCurrentUrl(): string {
    if (this.isControllerAttached) {
      try {
        const current = this.web.getUrl();
        if (current.length > 0) {
          return current;
        }
      } catch (_error) {
        // Fallback to configured URL if controller is unavailable.
      }
    }
    return this.url;
  }

  private readCurrentTitle(): string {
    if (this.isControllerAttached) {
      try {
        return this.web.getTitle();
      } catch (_error) {
        // Fallback to empty string if controller is unavailable.
      }
    }
    return '';
  }

  private update(): void {
    const props: Props = (this.props as Object) as Props;
    const nextUrl = props.source?.uri ?? '';
    const previousUrl = this.url;
    this.url = nextUrl;
    this.allowFileAccess = props.allowFileAccess ?? true;
    this.mediaPlaybackRequiresUserAction = props.mediaPlaybackRequiresUserAction ?? true;
    this.showsHorizontalScrollIndicator = props.showsHorizontalScrollIndicator ?? true;
    this.showsVerticalScrollIndicator = props.showsVerticalScrollIndicator ?? true;
    this.injectedJavaScript = props.injectedJavaScript ?? '';
    this.injectedJavaScriptBeforeContentLoaded = props.injectedJavaScriptBeforeContentLoaded ?? '';
    this.injectedJavaScriptObject =
      typeof props.injectedJavaScriptObject === 'string' && props.injectedJavaScriptObject.length > 0
        ? props.injectedJavaScriptObject
        : '{}';

    if (typeof props.webviewDebuggingEnabled === 'boolean') {
      try {
        webview.WebviewController.setWebDebuggingAccess(props.webviewDebuggingEnabled);
      } catch (_error) {
        // Ignore if WebView debugging access cannot be toggled.
      }
    }

    if (this.isControllerAttached && nextUrl.length > 0 && nextUrl !== previousUrl) {
      try {
        this.web.loadUrl(nextUrl);
      } catch (error) {
        const err = error as Error;
        console.warn('DomSurface loadUrl failed: ' + err.message);
      }
    }
  }

  aboutToAppear(): void {
    this.update();
    resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(
      this.viewId,
      (args: Object[]) => this.command(args)
    );
  }

  aboutToDisappear(): void {
    const resources = resourcesByAbility.get(this.ctx.uiAbilityContext);
    resources?.views.delete(this.viewId);
    if (this.webTag > 0) {
      resources?.views.delete('web:' + this.webTag);
    }
    if (this.isControllerAttached) {
      try {
        this.web.deleteJavaScriptRegister('ReactNativeWebView');
      } catch (_error) {
        // Ignore cleanup errors during teardown.
      }
      this.isControllerAttached = false;
    }
  }

  private async command(args: Object[]): Promise<null> {
    if (!this.isControllerAttached || args.length === 0) {
      return null;
    }
    const action = String(args[0]);
    try {
      if (action === 'reload') {
        this.web.refresh();
      } else if (action === 'injectJavaScript') {
        const script = args.length > 1 && typeof args[1] === 'string' ? args[1] : '';
        if (script.length > 0) {
          await this.web.runJavaScript(script);
        }
      } else if (action === 'scrollTo') {
        let x: number = 0;
        let y: number = 0;
        let animated: boolean = false;
        if (args.length > 1 && args[1] !== null && args[1] !== undefined) {
          const point = args[1] as Record<string, Object>;
          const rawX = point['x'];
          const rawY = point['y'];
          const rawAnimated = point['animated'];
          if (typeof rawX === 'number' && Number.isFinite(rawX)) {
            x = Math.max(0, rawX);
          }
          if (typeof rawY === 'number' && Number.isFinite(rawY)) {
            y = Math.max(0, rawY);
          }
          if (typeof rawAnimated === 'boolean') {
            animated = rawAnimated;
          }
        }
        if (animated) {
          this.web.scrollTo(x, y, 250);
        } else {
          this.web.scrollTo(x, y);
        }
      }
    } catch (error) {
      const err = error as Error;
      console.warn('DomSurface command failed (' + action + '): ' + err.message);
    }
    return null;
  }

  build() {
    Web({ src: this.url, controller: this.web })
      .width('100%')
      .height('100%')
      .javaScriptAccess(true)
      .domStorageAccess(true)
      .fileAccess(this.allowFileAccess)
      .mediaPlayGestureAccess(this.mediaPlaybackRequiresUserAction)
      .horizontalScrollBarAccess(this.showsHorizontalScrollIndicator)
      .verticalScrollBarAccess(this.showsVerticalScrollIndicator)
      .javaScriptProxy({
        object: this.bridge,
        name: 'ReactNativeWebView',
        methodList: ['postMessage', 'injectedObjectJson'],
        controller: this.web,
      })
      .onControllerAttached(() => {
        this.isControllerAttached = true;
        try {
          this.webTag = this.web.getWebId();
          resourcesByAbility.get(this.ctx.uiAbilityContext)?.views.set(
            'web:' + this.webTag,
            (args: Object[]) => this.command(args)
          );
        } catch (error) {
          const err = error as Error;
          console.warn('DomSurface onControllerAttached failed: ' + err.message);
        }
      })
      .onPageBegin(() => {
        if (this.injectedJavaScriptBeforeContentLoaded.length > 0) {
          this.web
            .runJavaScript(this.injectedJavaScriptBeforeContentLoaded)
            .catch((e: Error) => console.warn(e.message));
        }
      })
      .onPageEnd(() => {
        if (this.injectedJavaScript.length > 0) {
          this.web
            .runJavaScript(this.injectedJavaScript)
            .catch((e: Error) => console.warn(e.message));
        }
      })
      .onRenderExited((event) => {
        const didCrash = event !== undefined && event.renderExitReason === RenderExitReason.ProcessCrashed;
        const payload = new RenderProcessGonePayload(
          this.readCurrentUrl(),
          this.readCurrentTitle(),
          didCrash
        );
        emitExpoViewEvent(this.ctx, this.tag, this.viewId, payload.type, payload.data);
      })
  }
}
