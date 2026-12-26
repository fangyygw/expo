import { window } from '@kit.ArkUI';
import {
  AsyncFunction,
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

export class ScreenCaptureModule extends Module {
  private listening: window.Window | undefined = undefined;
  private protectedWindow: window.Window | undefined = undefined;
  private generation: number = 0;
  private pending: Promise<void> = Promise.resolve();
  private onScreenshot = (): void => this.sendEvent('onScreenshot', true);

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoScreenCapture');
      Events('onScreenshot');
      AsyncFunction('preventScreenCapture', () => this.setProtected(true));
      AsyncFunction('allowScreenCapture', () => this.setProtected(false));
      OnStartObserving('onScreenshot', () => {
        const token = ++this.generation;
        window.getLastWindow(this.appContext.ability).then((host: window.Window) => {
          if (this.generation === token && !this.listening) {
            host.on('screenshot', this.onScreenshot);
            this.listening = host;
          }
        }).catch((error: Error) => console.warn(error.message));
      });
      OnStopObserving('onScreenshot', () => {
        this.stopObserver();
      });
      OnDestroy(() => {
        this.stopObserver();
        this.setProtected(false).catch((error: Error) => console.warn(error.message));
      });
    });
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

  private stopObserver(): void {
    ++this.generation;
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
  }
}
