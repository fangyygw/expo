import { Want } from '@kit.AbilityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class URLChange {
  public url: string;

  constructor(url: string) {
    this.url = url;
  }
}

export class LinkingModule extends ExpoModule {
  public name: string = 'ExpoLinking';
  private initial: string | null = null;
  private subscribed: boolean = false;
  private awaitingFirstObserver: boolean = true;
  private pending: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.initial = context.launchUri || null;
    this.syncMethods.set('getLinkingURL', () => {
      this.pending = false;
      return this.initial;
    });
    this.syncMethods.set('clearInitialURL', () => {
      this.pending = false;
      this.initial = null;
      return null;
    });
  }

  public override onWant(want: Want): void {
    // A Want can arrive before the registry exists. Core replays it when the
    // module is installed. Only onURL emits a live event for an existing host.
    if (want.uri) this.initial = want.uri;
  }

  public override onURL(url: string): void {
    if (!url) return;
    this.initial = url;
    if (this.subscribed) {
      this.sendEvent('onURLReceived', new URLChange(url));
    } else if (this.awaitingFirstObserver) {
      // Preserve the last delivery between Router's initial read and subscribe.
      this.pending = true;
    }
  }

  public override observe(event: string, active: boolean): void {
    if (event === 'onURLReceived') {
      this.subscribed = active;
      if (active) {
        this.awaitingFirstObserver = false;
        const url = this.initial;
        if (url && this.pending) {
          this.pending = false;
          this.sendEvent('onURLReceived', new URLChange(url));
        }
      }
    }
  }
}
