import { window } from '@kit.ArkUI';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class ScreenCaptureModule extends ExpoModule {
  public name: string = 'ExpoScreenCapture';
  private listening: window.Window | undefined = undefined;
  private protectedWindow: window.Window | undefined = undefined;
  private generation: number = 0;
  private pending: Promise<void> = Promise.resolve();
  private onScreenshot = (): void => this.sendEvent('onScreenshot', true);

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('preventScreenCapture', () => this.setProtected(true));
    this.methods.set('allowScreenCapture', () => this.setProtected(false));
  }

  private async setProtected(active: boolean): Promise<null> {
    const result = this.pending.then(async () => {
      if (active && !this.protectedWindow) {
        const host = await window.getLastWindow(this.context.ability);
        if (!host.getWindowProperties().isPrivacyMode) {
          await host.setWindowPrivacyMode(true);
          this.protectedWindow = host;
        }
      } else if (!active && this.protectedWindow) {
        const target = this.protectedWindow;
        try {
          await target.setWindowPrivacyMode(false);
        } finally {
          if (this.protectedWindow === target) {
            this.protectedWindow = undefined;
          }
        }
      }
    });
    this.pending = result.catch(() => {});
    await result;
    return null;
  }

  public override observe(event: string, active: boolean): void {
    if (event !== 'onScreenshot') {
      return;
    }
    const token = ++this.generation;
    if (!active) {
      const target = this.listening;
      this.listening = undefined;
      if (target) {
        try {
          target.off('screenshot', this.onScreenshot);
        } catch (error) {
          const err = error as Error;
          console.warn(err.message);
        }
      }
      return;
    }
    window.getLastWindow(this.context.ability).then((host: window.Window) => {
      if (this.generation === token && !this.listening) {
        host.on('screenshot', this.onScreenshot);
        this.listening = host;
      }
    }).catch((error: Error) => console.warn(error.message));
  }

  public override destroy(): void {
    this.observe('onScreenshot', false);
    this.setProtected(false).catch((error: Error) => console.warn(error.message));
  }
}
